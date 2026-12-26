import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { getSalesOptions, listSalesOrders, readSalesInput } from "@/lib/core/sales-orders";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditSalesOrders, salesCode, salesOrderErrors } from "@/lib/sales-order";
import { todayIn } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("sales-orders")?.roles.includes(member.role)) return refuse("Your role cannot open sales orders.", 403);

  return Response.json(await listSalesOrders(member, new URL(request.url).searchParams));
}

/** Saves a draft. No stock is held until it is confirmed. */
export async function POST(request: Request) {
  const member = await requireEditor(canEditSalesOrders, { action: "salesOrder.create", entity: "salesOrder", summary: "Tried to create a sales order" }, "Your role cannot create sales orders.");
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const input = await readSalesInput(request);
  const options = await getSalesOptions(member);
  const warehouse = options.warehouses.find(({ id }) => id === input.warehouseId);
  const errors = salesOrderErrors({ ...input, warehouseId: warehouse?.id ?? "" }, new Map(options.products.map(({ id, unit }) => [id, unit])), todayIn(timezone));
  if (!warehouse || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    const id = await prisma.$transaction(async (db) => {
      // For the number, which counts up in each organization.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const last = await db.salesOrder.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const order = await db.salesOrder.create({
        data: {
          organizationId,
          number,
          warehouseId: warehouse.id,
          customerName: input.customerName,
          customerPhone: input.customerPhone || null,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          note: input.note || null,
          createdById: userId,
          items: { create: input.lines.map(({ productId, quantity, price }) => ({ organizationId, productId, quantity, unitPrice: price })) },
        },
        select: { id: true },
      });
      await writeAudit(member, { action: "salesOrder.create", entity: "salesOrder", entityId: order.id, summary: `Created sales order ${salesCode(number)} for ${input.customerName}` }, db);
      return order.id;
    });
    return Response.json({ success: true, id }, { status: 201 });
  } catch (error) {
    console.error("Could not create sales order", error);
    return refuse("We could not save this order. Please try again.", 500);
  }
}
