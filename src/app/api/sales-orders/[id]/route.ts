import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { getSalesOptions, getSalesOrder, readSalesInput } from "@/lib/core/sales-orders";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { SALES_ACTIONS, canEditSalesOrders, salesCode, salesOrderErrors, type SalesAction } from "@/lib/sales-order";
import { todayIn } from "@/lib/stock";

const NOT_FOUND = "We could not find this order.";
const MOVED_ON = "This order has changed in the meantime. Refresh the page and try again.";
const NOT_ALLOWED = "Your role cannot change sales orders.";

export async function GET(_request: Request, { params }: RouteContext<"/api/sales-orders/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("sales-orders")?.roles.includes(member.role)) return refuse("Your role cannot open sales orders.", 403);

  const details = await getSalesOrder(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Changes a draft. Confirmed orders hold stock, so they are cancelled and made again instead. */
export async function PUT(request: Request, { params }: RouteContext<"/api/sales-orders/[id]">) {
  const { id } = await params;
  const audit = { action: "salesOrder.update", entity: "salesOrder" as const, entityId: id };
  const member = await requireEditor(canEditSalesOrders, { ...audit, summary: "Tried to edit a sales order" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId, timezone } = member;
  const order = await prisma.salesOrder.findFirst({ where: { id, organizationId }, select: { number: true, status: true } });
  if (!order) return refuse(NOT_FOUND, 404);

  const input = await readSalesInput(request);
  const options = await getSalesOptions(member);
  const warehouse = options.warehouses.find((option) => option.id === input.warehouseId);
  const errors = salesOrderErrors({ ...input, warehouseId: warehouse?.id ?? "" }, new Map(options.products.map((product) => [product.id, product.unit])), todayIn(timezone));
  if (!warehouse || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    await prisma.$transaction(async (db) => {
      const { count } = await db.salesOrder.updateMany({
        where: { id, organizationId, status: "DRAFT" },
        data: {
          warehouseId: warehouse.id,
          customerName: input.customerName,
          customerPhone: input.customerPhone || null,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          note: input.note || null,
        },
      });
      if (count === 0) throw new Rejected(MOVED_ON);

      await db.salesOrderItem.deleteMany({ where: { salesOrderId: id, organizationId } });
      await db.salesOrderItem.createMany({ data: input.lines.map(({ productId, quantity, price }) => ({ organizationId, salesOrderId: id, productId, quantity, unitPrice: price })) });
      await writeAudit(member, { ...audit, summary: `Edited sales order ${salesCode(order.number)}` }, db);
    });
    return Response.json({ success: true, id });
  } catch (error) {
    if (error instanceof Rejected) return refuse(error.message, 409);
    console.error("Could not edit sales order", error);
    return refuse("We could not save your changes. Please try again.", 500);
  }
}

/** Confirms (and holds stock), holds more for a backorder, or cancels (and releases it). */
export async function PATCH(request: Request, { params }: RouteContext<"/api/sales-orders/[id]">) {
  const { id } = await params;
  const body: { action?: unknown } | null = await request.json().catch(() => null);
  const action = String(body?.action) as SalesAction;
  if (!Object.hasOwn(SALES_ACTIONS, action)) return refuse("Choose what to do with this order.", 400);

  const audit = { action: `salesOrder.${action}`, entity: "salesOrder" as const, entityId: id };
  const member = await requireEditor(canEditSalesOrders, { ...audit, summary: `Tried to ${action} a sales order` }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId, timezone } = member;

  try {
    await prisma.$transaction(
      async (db) => {
        // Locked until the end, so the same order cannot hold stock twice.
        await db.$queryRaw`SELECT id FROM sales_order WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
        const order = await db.salesOrder.findFirst({
          where: { id, organizationId },
          include: { warehouse: { select: { name: true } }, items: { include: { reservations: true } } },
        });
        if (!order) throw new Rejected(NOT_FOUND);
        if (!SALES_ACTIONS[action].from.includes(order.status)) throw new Rejected(MOVED_ON);

        const { warehouseId } = order;
        const [warehouse] = await db.$queryRaw<{ id: string }[]>`
          SELECT id FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
        if (!warehouse && action !== "cancel") throw new Rejected("The warehouse of this order is archived.");
        // Every stock change takes this lock, so two orders cannot hold the same goods.
        const products = await db.$queryRaw<{ status: string }[]>`SELECT status FROM product WHERE id IN (${Prisma.join(order.items.map(({ productId }) => productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;
        if (action === "confirm" && products.some(({ status }) => status !== "ACTIVE")) throw new Rejected("A product on this order is archived. Remove it first.");

        let extra = "";
        if (action === "cancel") {
          for (const reservation of order.items.flatMap((item) => item.reservations)) {
            await db.stock.update({
              where: { id: reservation.stockId, organizationId },
              data: { reserved: { decrement: reservation.quantity }, available: { increment: reservation.quantity } },
            });
          }
          await db.stockReservation.deleteMany({ where: { organizationId, item: { salesOrderId: id } } });
          await db.dispatch.updateMany({ where: { organizationId, salesOrderId: id, status: "PACKED" }, data: { status: "CANCELLED" } });
          if (order.status !== "DRAFT") extra = order.status === "PARTIALLY_SENT" ? ", the part not yet sent" : " and released its stock";
        } else {
          const today = new Date(todayIn(timezone));
          let held = 0;
          let short = 0;

          for (const item of order.items) {
            let need = item.quantity.minus(item.dispatched).minus(item.reservations.reduce((sum, { quantity }) => sum.plus(quantity), new Prisma.Decimal(0)));
            // The batch that expires first is used first. Expired batches are never held.
            const rows = await db.stock.findMany({
              where: { organizationId, warehouseId, productId: item.productId, available: { gt: 0 }, OR: [{ expiryDate: null }, { expiryDate: { gte: today } }] },
              orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { batchNumber: "asc" }],
            });

            for (const row of rows) {
              if (need.lte(0)) break;
              const take = Prisma.Decimal.min(need, row.available);
              const { count } = await db.stock.updateMany({
                where: { id: row.id, organizationId, available: { gte: take } },
                data: { available: { decrement: take }, reserved: { increment: take } },
              });
              if (count === 0) throw new Rejected(MOVED_ON);
              await db.stockReservation.upsert({
                where: { itemId_stockId: { itemId: item.id, stockId: row.id } },
                create: { organizationId, itemId: item.id, stockId: row.id, quantity: take },
                update: { quantity: { increment: take } },
              });
              need = need.minus(take);
              held++;
            }
            if (need.gt(0)) short++;
          }

          if (action === "reserve" && held === 0) throw new Rejected(`${order.warehouse.name} has no more of the missing products yet.`);
          if (action === "confirm") await db.salesOrder.update({ where: { id, organizationId }, data: { status: "CONFIRMED" } });
          extra = short > 0 ? `, ${short} ${short === 1 ? "product" : "products"} on backorder` : ", all stock held";
        }

        if (action === "cancel") await db.salesOrder.update({ where: { id, organizationId }, data: { status: "CANCELLED" } });
        await writeAudit(member, { ...audit, summary: `${SALES_ACTIONS[action].done} sales order ${salesCode(order.number)}${extra}` }, db);
      },
      // A large order writes several rows per product.
      { timeout: 30_000 },
    );
    return Response.json({ success: true, id });
  } catch (error) {
    if (error instanceof Rejected) {
      if (error.message === NOT_FOUND) return refuse(NOT_FOUND, 404);
      await writeAudit(member, { ...audit, summary: `Could not ${action} a sales order: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error(`Could not ${action} sales order`, error);
    return refuse("We could not save this. No stock was changed. Please try again.", 500);
  }
}
