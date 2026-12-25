import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { findWarehouseErrors, hasRoomForWarehouse, readWarehouseInput } from "@/lib/core/warehouses";
import { prisma } from "@/lib/prisma";
import { canEditWarehouses, limitMessage } from "@/lib/warehouse";

const NOT_FOUND = "We could not find this warehouse.";
const NOT_ALLOWED = "Your role cannot change warehouses.";

export async function PUT(request: Request, { params }: RouteContext<"/api/warehouses/[id]">) {
  const { id } = await params;
  const member = await requireEditor(canEditWarehouses, { action: "warehouse.update", entity: "warehouse", entityId: id, summary: "Tried to edit a warehouse" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId } = member;
  if (!(await prisma.warehouse.findFirst({ where: { id, organizationId }, select: { id: true } }))) return refuse(NOT_FOUND, 404);

  const input = await readWarehouseInput(request);
  const errors = await findWarehouseErrors(input, organizationId, id);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    await prisma.$transaction(async (db) => {
      await db.warehouse.update({ where: { id, organizationId }, data: { name: input.name, address: input.address || null } });
      await writeAudit(member, { action: "warehouse.update", entity: "warehouse", entityId: id, summary: `Edited warehouse ${input.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a warehouse with this name.", 409);
    console.error("Could not edit warehouse", error);
    return refuse("We could not save your changes. Please try again.", 500);
  }
}

/** Archives or restores a warehouse. It is never deleted, because the stock history still needs it. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/warehouses/[id]">) {
  const { id } = await params;
  const body: { status?: unknown } | null = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "ACTIVE" && status !== "ARCHIVED") return refuse("Choose active or archived.", 400);

  const archive = status === "ARCHIVED";
  const action = archive ? "warehouse.archive" : "warehouse.restore";
  const member = await requireEditor(
    canEditWarehouses,
    { action, entity: "warehouse", entityId: id, summary: `Tried to ${archive ? "archive" : "restore"} a warehouse` },
    NOT_ALLOWED,
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  try {
    const problem = await prisma.$transaction(async (db) => {
      const hasRoom = archive || (await hasRoomForWarehouse(member, db));
      // Locked, so no stock can arrive between the check and the archiving.
      const [warehouse] = await db.$queryRaw<{ name: string; status: string }[]>`
        SELECT name, status::text FROM warehouse WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
      if (!warehouse) return refuse(NOT_FOUND, 404);
      if (warehouse.status === status) return null;
      if (!hasRoom) return refuse(limitMessage(member.plan), 403);

      const inUse = archive && (await db.stock.findFirst({
        where: { warehouseId: id, OR: (["available", "reserved", "damaged", "quarantined", "inTransit"] as const).map((column) => ({ [column]: { gt: 0 } })) },
        select: { id: true },
      }));
      if (inUse) return refuse(`${warehouse.name} still holds stock. It can be archived once it is empty.`, 409);

      await db.warehouse.update({ where: { id, organizationId }, data: { status } });
      await writeAudit(member, { action, entity: "warehouse", entityId: id, summary: `${archive ? "Archived" : "Restored"} warehouse ${warehouse.name}` }, db);
      return null;
    });
    if (!problem) return Response.json({ success: true });

    if (problem.status !== 404) await writeAudit(member, { action, entity: "warehouse", entityId: id, summary: `Could not ${archive ? "archive a warehouse: it holds stock" : "restore a warehouse: plan limit reached"}`, success: false });
    return problem;
  } catch (error) {
    console.error("Could not change warehouse status", error);
    return refuse("We could not change this warehouse. Please try again.", 500);
  }
}
