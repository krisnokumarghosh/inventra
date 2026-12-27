import { Prisma } from "@/generated/prisma/client";
import type { StockCondition } from "@/generated/prisma/enums";
import { CONDITION_COLUMN } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse, writeAudit, type ApiMember } from "@/lib/core/member";
import { listReturnable, listReturns } from "@/lib/core/returns";
import { moveSerials, readSerialIds, serialNote } from "@/lib/core/serials";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { orderCode } from "@/lib/purchase-order";
import { canCreateReturn, returnCode, returnErrors, serialsNeeded, type ReturnInput, type ReturnKind } from "@/lib/return";
import { salesCode } from "@/lib/sales-order";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("returns")?.roles.includes(member.role)) return refuse("Your role cannot open returns.", 403);

  return Response.json(await listReturns(member, new URL(request.url).searchParams));
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {
  constructor(
    message: string,
    readonly status = 409,
    readonly errors?: object,
  ) {
    super(message);
  }
}

async function readInput(request: Request): Promise<ReturnInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines = Array.isArray(body?.lines) ? body.lines.slice(0, 500) : [];
  return {
    kind: text(body?.kind),
    orderId: text(body?.orderId),
    reason: text(body?.reason),
    lines: lines.map((line) => ({ key: text(line?.key), quantity: text(line?.quantity) })).filter((line) => line.quantity),
    serialIds: readSerialIds(body?.serialIds),
  };
}

/** The order and the lines asked for, checked inside the transaction once everything is locked. */
async function check(db: Prisma.TransactionClient, member: ApiMember, kind: ReturnKind, input: ReturnInput) {
  const [order] = await listReturnable(member, kind, input.orderId, db);
  if (!order) throw new Rejected("Nothing on this order can be returned any more.");
  const errors = returnErrors(input, order);
  if (Object.keys(errors).length > 0) throw new Rejected("Check the highlighted fields.", 400, errors);
  return order;
}

/** Asks for a customer's return. No stock changes until it is inspected. */
async function requestSalesReturn(db: Prisma.TransactionClient, member: ApiMember, input: ReturnInput) {
  const { organizationId, userId } = member;
  // The same lock as sending the order, so what was sent does not change meanwhile.
  await db.$queryRaw`SELECT id FROM sales_order WHERE id = ${input.orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
  // Return numbers count up across the organization.
  await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
  const order = await check(db, member, "sales", input);

  const last = await db.salesReturn.aggregate({ where: { organizationId }, _max: { number: true } });
  const number = (last._max.number ?? 0) + 1;
  const { id } = await db.salesReturn.create({
    data: {
      organizationId,
      number,
      salesOrderId: order.id,
      reason: input.reason,
      createdById: userId,
      items: { create: input.lines.map(({ key, quantity }) => ({ salesOrderItemId: key, quantity })) },
    },
    select: { id: true },
  });
  await writeAudit(member, { action: "return.request", entity: "return", entityId: id, summary: `Asked for return ${returnCode("sales", number)} of ${salesCode(order.number)} from ${order.party}` }, db);
  return id;
}

/** Sends goods back to the supplier: the stock leaves at once, at the price on the purchase order. */
async function createPurchaseReturn(db: Prisma.TransactionClient, member: ApiMember, input: ReturnInput) {
  const { organizationId, userId } = member;
  // Locked in the same order as receiving a delivery.
  await db.$queryRaw`SELECT id FROM purchase_order WHERE id = ${input.orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
  await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

  const chosen = await db.stock.findMany({ where: { organizationId, id: { in: input.lines.map(({ key }) => key.split(":")[0]) } }, select: { warehouseId: true, productId: true } });
  if (chosen.length > 0) {
    await db.$queryRaw`SELECT id FROM warehouse WHERE id IN (${Prisma.join(chosen.map(({ warehouseId }) => warehouseId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR SHARE`;
    // Every stock change takes this lock, so the history adds up.
    await db.$queryRaw`SELECT id FROM product WHERE id IN (${Prisma.join(chosen.map(({ productId }) => productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;
  }
  const order = await check(db, member, "purchase", input);
  const prices = new Map((await db.purchaseOrderItem.findMany({ where: { organizationId, purchaseOrderId: order.id }, select: { productId: true, unitPrice: true } })).map((item) => [item.productId, item.unitPrice]));

  const last = await db.purchaseReturn.aggregate({ where: { organizationId }, _max: { number: true } });
  const number = (last._max.number ?? 0) + 1;
  const { id } = await db.purchaseReturn.create({ data: { organizationId, number, purchaseOrderId: order.id, reason: input.reason, createdById: userId }, select: { id: true } });

  for (const { key, quantity } of input.lines) {
    const [stockId, condition] = key.split(":") as [string, StockCondition];
    const column = CONDITION_COLUMN[condition];
    const { count } = await db.stock.updateMany({ where: { id: stockId, organizationId, [column]: { gte: quantity } }, data: { [column]: { decrement: quantity } } });
    if (count === 0) throw new Rejected("This stock has changed in the meantime. Check the numbers and try again.");

    const { warehouseId, productId, batchNumber, expiryDate } = await db.stock.findUniqueOrThrow({ where: { id: stockId, organizationId } });
    const unitCost = prices.get(productId)!;
    await db.purchaseReturnItem.create({ data: { returnId: id, productId, stockId, condition, quantity, unitCost } });
    const { _sum } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true, damaged: true, quarantined: true } });
    await db.stockMovement.create({
      data: { organizationId, warehouseId, productId, batchNumber, expiryDate, userId, type: "RETURN", condition, quantity: new Prisma.Decimal(quantity).negated(), balance: _sum[column] ?? 0, unitCost },
    });
  }

  // The named units leave for good. The check above made sure there are as many as needed.
  const removed: string[] = [];
  for (const { key, options } of serialsNeeded(input.lines, order)) {
    const [productId, warehouseId] = key.split(":");
    const ids = options.map((option) => option.id).filter((value) => input.serialIds!.includes(value));
    const serials = await moveSerials(db, { organizationId, productId, warehouseId, ids, from: ["IN_STOCK", "RETURNED"], data: { status: "REMOVED" } });
    if (!serials) throw new Rejected("A chosen serial number is no longer in stock. Refresh the page.");
    removed.push(...serials);
  }

  await writeAudit(member, { action: "return.supplier", entity: "return", entityId: id, summary: `Sent back ${returnCode("purchase", number)} of ${orderCode(order.number)} to ${order.party}${serialNote(removed)}` }, db);
  return id;
}

export async function POST(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  const input = await readInput(request);
  const kind = input.kind === "sales" || input.kind === "purchase" ? input.kind : null;
  if (!kind) return refuse("Refresh the page and try again.", 400);

  const audit = { action: kind === "sales" ? "return.request" : "return.supplier", entity: "return" as const };
  if (!canCreateReturn(kind, member.role)) {
    await writeAudit(member, { ...audit, summary: "Tried to record a return", success: false });
    return refuse("Your role cannot record these returns.", 403);
  }

  try {
    const id = await prisma.$transaction((db) => (kind === "sales" ? requestSalesReturn : createPurchaseReturn)(db, member, input), { timeout: 30_000 });
    return Response.json({ success: true, id }, { status: 201 });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not record a return: ${error.message}`, success: false });
      return refuse(error.message, error.status, error.errors);
    }
    console.error("Could not record return", error);
    return refuse("We could not save this return. No stock was changed. Please try again.", 500);
  }
}
