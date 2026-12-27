import { Prisma } from "@/generated/prisma/client";
import { getDispatch } from "@/lib/core/dispatches";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";
import { canDispatch, dispatchCode, type DispatchAction } from "@/lib/dispatch";
import { prisma } from "@/lib/prisma";
import { salesCode } from "@/lib/sales-order";
import { todayIn } from "@/lib/stock";

const NOT_FOUND = "We could not find this dispatch.";
const MOVED_ON = "This has changed in the meantime. Refresh the page and try again.";

export async function GET(_request: Request, { params }: RouteContext<"/api/dispatches/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("dispatch")?.roles.includes(member.role)) return refuse("Your role cannot open dispatch.", 403);

  const details = await getDispatch(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Sends a packed dispatch, which takes the stock out of the warehouse, or unpacks it. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/dispatches/[id]">) {
  const { id } = await params;
  const body: { action?: unknown; serialIds?: unknown } | null = await request.json().catch(() => null);
  const action = String(body?.action) as DispatchAction;
  const serialIds = [...new Set(Array.isArray(body?.serialIds) ? body.serialIds.filter((value): value is string => typeof value === "string").slice(0, 5000) : [])];
  if (action !== "send" && action !== "cancel") return refuse("Choose what to do with this dispatch.", 400);

  const audit = { action: `dispatch.${action}`, entity: "salesOrder" as const };
  const verb = action === "send" ? "send" : "unpack";
  const member = await requireEditor(canDispatch, { ...audit, summary: `Tried to ${verb} a dispatch` }, "Your role cannot change dispatches.");
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const found = await prisma.dispatch.findFirst({ where: { id, organizationId }, select: { salesOrderId: true } });
  if (!found) return refuse(NOT_FOUND, 404);
  const orderId = found.salesOrderId;

  try {
    await prisma.$transaction(
      async (db) => {
        // The same lock as confirming and cancelling the order, so they cannot happen at once.
        await db.$queryRaw`SELECT id FROM sales_order WHERE id = ${orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
        const dispatch = await db.dispatch.findFirst({
          where: { id, organizationId },
          include: {
            salesOrder: { select: { number: true, warehouseId: true, status: true } },
            items: { include: { item: { select: { productId: true, product: { select: { name: true, costPrice: true, tracksSerial: true } } } }, stock: true } },
          },
        });
        if (!dispatch || dispatch.status !== "PACKED") throw new Rejected(MOVED_ON);
        const code = `${dispatchCode(dispatch.number)} for ${salesCode(dispatch.salesOrder.number)}`;

        if (action === "cancel") {
          await db.dispatch.update({ where: { id, organizationId }, data: { status: "CANCELLED" } });
          await writeAudit(member, { ...audit, entityId: orderId, summary: `Unpacked ${code}` }, db);
          return;
        }

        const { warehouseId } = dispatch.salesOrder;
        const [warehouse] = await db.$queryRaw<{ id: string }[]>`
          SELECT id FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
        if (!warehouse) throw new Rejected("The warehouse of this order is archived.");
        // Every stock change takes this lock, so the history adds up.
        await db.$queryRaw`SELECT id FROM product WHERE id IN (${Prisma.join(dispatch.items.map(({ item }) => item.productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;

        const today = new Date(todayIn(timezone));
        for (const { itemId, stockId, quantity, item, stock } of dispatch.items) {
          if (stock.expiryDate && stock.expiryDate < today) throw new Rejected(`Batch ${stock.batchNumber} has expired and cannot be sent. Unpack this dispatch.`);

          const key = { itemId_stockId: { itemId, stockId } };
          const reservation = await db.stockReservation.findUnique({ where: { ...key, organizationId } });
          if (!reservation || reservation.quantity.lt(quantity)) throw new Rejected(MOVED_ON);
          if (reservation.quantity.eq(quantity)) await db.stockReservation.delete({ where: key });
          else await db.stockReservation.update({ where: key, data: { quantity: { decrement: quantity } } });

          const { count } = await db.stock.updateMany({ where: { id: stockId, organizationId, reserved: { gte: quantity } }, data: { reserved: { decrement: quantity } } });
          if (count === 0) throw new Rejected(MOVED_ON);
          await db.salesOrderItem.update({ where: { id: itemId, organizationId }, data: { dispatched: { increment: quantity } } });

          const { _sum } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId: item.productId }, _sum: { available: true } });
          await db.stockMovement.create({
            data: {
              organizationId,
              warehouseId,
              productId: item.productId,
              batchNumber: stock.batchNumber,
              expiryDate: stock.expiryDate,
              userId,
              type: "DISPATCH",
              dispatchId: id,
              quantity: quantity.negated(),
              balance: _sum.available ?? 0,
              unitCost: item.product.costPrice,
            },
          });
        }

        // Serial numbers, under the product locks taken above. Every unit with a number on record must be named.
        const chosen = await db.serialNumber.findMany({
          where: { id: { in: serialIds }, organizationId, warehouseId, status: "IN_STOCK", productId: { in: dispatch.items.filter(({ item }) => item.product.tracksSerial).map(({ item }) => item.productId) } },
          orderBy: { serial: "asc" },
          select: { id: true, productId: true, serial: true },
        });
        if (chosen.length !== serialIds.length) throw new Rejected("A chosen serial number is no longer in stock here. Refresh the page.");
        for (const productId of new Set(dispatch.items.filter(({ item }) => item.product.tracksSerial).map(({ item }) => item.productId))) {
          const lines = dispatch.items.filter(({ item }) => item.productId === productId);
          const quantity = lines.reduce((sum, line) => sum + Number(line.quantity), 0);
          const needed = Math.min(quantity, await db.serialNumber.count({ where: { organizationId, productId, warehouseId, status: "IN_STOCK" } }));
          if (chosen.filter((serial) => serial.productId === productId).length !== needed) throw new Rejected(`Choose ${needed} serial ${needed === 1 ? "number" : "numbers"} for ${lines[0].item.product.name}.`);
        }
        if (chosen.length > 0) await db.serialNumber.updateMany({ where: { id: { in: serialIds }, organizationId }, data: { status: "SOLD" } });
        const sold = chosen.length > 0 ? `. Serial numbers: ${chosen.map(({ serial }) => serial).join(", ")}` : "";

        const items = await db.salesOrderItem.findMany({ where: { organizationId, salesOrderId: orderId }, select: { quantity: true, dispatched: true } });
        const complete = items.every((item) => item.dispatched.gte(item.quantity));
        await db.salesOrder.update({ where: { id: orderId, organizationId }, data: { status: complete ? "SENT" : "PARTIALLY_SENT" } });
        await db.dispatch.update({ where: { id, organizationId }, data: { status: "SENT", sentById: userId, sentAt: new Date() } });
        await writeAudit(member, { ...audit, entityId: orderId, summary: `Sent ${code}${complete ? ", the order is complete" : ""}${sold}` }, db);
      },
      // A large parcel writes several rows per line.
      { timeout: 30_000 },
    );
    return Response.json({ success: true, id });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, entityId: orderId, summary: `Could not ${verb} a dispatch: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error(`Could not ${verb} dispatch`, error);
    return refuse("We could not save this. No stock was changed. Please try again.", 500);
  }
}
