import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { findWarehouseErrors, hasRoomForWarehouse, readWarehouseInput } from "@/lib/core/warehouses";
import { findMenuItem } from "@/lib/dashboard-menu";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { canEditWarehouses, limitMessage, type WarehouseList } from "@/lib/warehouse";

/** The organization's warehouses: searched, filtered, sorted and split into pages. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("warehouses")?.roles.includes(member.role)) return refuse("Your role cannot open warehouses.", 403);

  const { organizationId } = member;
  const params = new URL(request.url).searchParams;
  const contains = { contains: params.get("q")?.trim().slice(0, 100), mode: "insensitive" } as const;
  const status = params.get("status");
  const where: Prisma.WarehouseWhereInput = {
    organizationId,
    ...(status !== "all" && { status: status === "archived" ? "ARCHIVED" : "ACTIVE" }),
    ...(contains.contains && { OR: [{ name: contains }, { address: contains }] }),
  };

  const [total, activeCount] = await Promise.all([prisma.warehouse.count({ where }), prisma.warehouse.count({ where: { organizationId, status: "ACTIVE" } })]);
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.warehouse.findMany({
    where,
    orderBy: [{ name: params.get("dir") === "desc" ? "desc" : "asc" }, { id: "asc" }],
    skip,
    take,
    select: { id: true, name: true, address: true, status: true },
  });
  // One line per product and warehouse, however many batches there are.
  const held = await prisma.stock.groupBy({ by: ["warehouseId", "productId"], where: { organizationId, warehouseId: { in: rows.map(({ id }) => id) } } });

  return Response.json({
    warehouses: rows.map((row) => ({ ...row, productCount: held.filter(({ warehouseId }) => warehouseId === row.id).length })),
    total,
    page,
    pages,
    activeCount,
  } satisfies WarehouseList);
}

export async function POST(request: Request) {
  const member = await requireEditor(
    canEditWarehouses,
    { action: "warehouse.create", entity: "warehouse", summary: "Tried to add a warehouse" },
    "Your role cannot change warehouses.",
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const input = await readWarehouseInput(request);
  const errors = await findWarehouseErrors(input, organizationId);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    const created = await prisma.$transaction(async (db) => {
      if (!(await hasRoomForWarehouse(member, db))) return false;
      const { id } = await db.warehouse.create({ data: { name: input.name, address: input.address || null, organizationId }, select: { id: true } });
      await writeAudit(member, { action: "warehouse.create", entity: "warehouse", entityId: id, summary: `Added warehouse ${input.name}` }, db);
      return true;
    });
    if (created) return Response.json({ success: true }, { status: 201 });

    await writeAudit(member, { action: "warehouse.create", entity: "warehouse", summary: `Could not add warehouse ${input.name}: plan limit reached`, success: false });
    return refuse(limitMessage(member.plan), 403);
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a warehouse with this name.", 409);
    console.error("Could not add warehouse", error);
    return refuse("We could not add this warehouse. Please try again.", 500);
  }
}
