import { binCodeError } from "@/lib/bin";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { getWarehouseBins } from "@/lib/core/warehouse-bins";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditWarehouses } from "@/lib/warehouse";

const NOT_ALLOWED = "Your role cannot change bins.";
const ARCHIVED = "We could not find an active warehouse or bin. Refresh and try again.";

const read = async (request: Request, fields: string[]) => {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  return fields.map((field) => (typeof body?.[field] === "string" ? body[field].trim() : ""));
};

/** ?warehouse= gives its bins and stock lines. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("warehouses")?.roles.includes(member.role)) return refuse("Your role cannot open warehouses.", 403);

  const params = new URL(request.url).searchParams;
  const found = await getWarehouseBins(member, params.get("warehouse") ?? "", params);
  return found ? Response.json(found) : refuse("We could not find this warehouse.", 404);
}

/** Adds a bin to a warehouse. */
export async function POST(request: Request) {
  const attempt = { action: "bin.create", entity: "bin" } as const;
  const member = await requireEditor(canEditWarehouses, { ...attempt, summary: "Tried to add a bin" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const [warehouseId, typed] = await read(request, ["warehouseId", "code"]);
  const problem = binCodeError(typed);
  if (problem) return refuse(problem, 400);
  const code = typed.toUpperCase();

  try {
    const added = await prisma.$transaction(async (db) => {
      const warehouse = await db.warehouse.findFirst({ where: { id: warehouseId, organizationId, status: "ACTIVE" }, select: { name: true } });
      if (!warehouse) return false;
      const { id } = await db.bin.create({ data: { organizationId, warehouseId, code }, select: { id: true } });
      await writeAudit(member, { ...attempt, entityId: id, summary: `Added bin ${code} in ${warehouse.name}` }, db);
      return true;
    });
    return added ? Response.json({ success: true }, { status: 201 }) : refuse(ARCHIVED, 404);
  } catch (error) {
    if (isDuplicate(error)) return refuse(`This warehouse already has a bin ${code}.`, 409);
    console.error("Could not add bin", error);
    return refuse("We could not add this bin. Please try again.", 500);
  }
}

/** Puts a stock line in a bin of its own warehouse, or takes it out with an empty `binId`. Quantities do not change. */
export async function PATCH(request: Request) {
  const [stockId, binId] = await read(request, ["stockId", "binId"]);
  const attempt = { action: "bin.assign", entity: "bin", entityId: binId || stockId } as const;
  const member = await requireEditor(canEditWarehouses, { ...attempt, summary: "Tried to move stock to a bin" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId } = member;
  try {
    const moved = await prisma.$transaction(async (db) => {
      const stock = await db.stock.findFirst({
        where: { id: stockId, organizationId, warehouse: { status: "ACTIVE" } },
        include: { product: { select: { name: true } }, warehouse: { select: { name: true } } },
      });
      if (!stock) return false;
      // Held, so the bin cannot be removed before the line is in it.
      if (binId) await db.$queryRaw`SELECT id FROM bin WHERE id = ${binId} AND "organizationId" = ${organizationId} FOR SHARE`;
      const bin = binId ? await db.bin.findFirst({ where: { id: binId, organizationId, warehouseId: stock.warehouseId } }) : null;
      if (binId && !bin) return false;

      await db.stock.update({ where: { id: stockId, organizationId }, data: { binId: bin?.id ?? null } });
      const what = `${stock.product.name}${stock.batchNumber && `, batch ${stock.batchNumber}`} in ${stock.warehouse.name}`;
      await writeAudit(member, { ...attempt, summary: bin ? `Put ${what} in bin ${bin.code}` : `Took ${what} out of its bin` }, db);
      return true;
    });
    if (moved) return Response.json({ success: true });

    await writeAudit(member, { ...attempt, summary: "Could not move stock to a bin: not found", success: false });
    return refuse(ARCHIVED, 404);
  } catch (error) {
    console.error("Could not assign bin", error);
    return refuse("We could not move this. Please try again.", 500);
  }
}
