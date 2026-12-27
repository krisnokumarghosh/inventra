import { Prisma } from "@/generated/prisma/client";
import { CONDITION_COLUMN } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { getReturn, sentParts } from "@/lib/core/returns";
import { moveSerials, readSerialIds, serialNote } from "@/lib/core/serials";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { DISPOSITIONS, canInspectReturns, returnCode, type InspectLine } from "@/lib/return";
import { todayIn } from "@/lib/stock";

const NOT_FOUND = "We could not find this return.";

export async function GET(_request: Request, { params }: RouteContext<"/api/returns/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("returns")?.roles.includes(member.role)) return refuse("Your role cannot open returns.", 403);

  const details = await getReturn(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** The inspection of a customer's return: each line goes back into stock somewhere, or the whole return is rejected. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/returns/[id]">) {
  const { id } = await params;
  const body: { action?: unknown; lines?: unknown } | null = await request.json().catch(() => null);
  const action = body?.action;
  if (action !== "complete" && action !== "reject") return refuse("Choose what to do with this return.", 400);
  const chosen = new Map(
    (Array.isArray(body?.lines) ? (body.lines as InspectLine[]) : []).map((line) => [String(line?.id), { disposition: String(line?.disposition), batch: String(line?.batch ?? ""), serialIds: readSerialIds(line?.serialIds) }]),
  );

  const audit = { action: `return.${action}`, entity: "return" as const, entityId: id };
  const member = await requireEditor(canInspectReturns, { ...audit, summary: `Tried to ${action} a return` }, "Your role cannot inspect returns.");
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const found = await prisma.salesReturn.findFirst({ where: { id, organizationId }, select: { salesOrderId: true } });
  if (!found) return refuse(NOT_FOUND, 404);
  const orderId = found.salesOrderId;

  try {
    await prisma.$transaction(
      async (db) => {
        // The same lock as asking for a return, so two decisions cannot happen at once.
        await db.$queryRaw`SELECT id FROM sales_order WHERE id = ${orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
        const entry = await db.salesReturn.findFirst({
          where: { id, organizationId },
          include: {
            salesOrder: { select: { warehouseId: true } },
            items: { include: { salesOrderItem: { select: { productId: true, product: { select: { name: true, costPrice: true } } } } } },
          },
        });
        if (!entry || entry.status !== "REQUESTED") throw new Rejected("This return was already decided. Refresh the page.");
        const code = returnCode("sales", entry.number);
        const decided = { decidedById: userId, decidedAt: new Date() };

        if (action === "reject") {
          await db.salesReturn.update({ where: { id, organizationId }, data: { status: "REJECTED", ...decided } });
          await writeAudit(member, { ...audit, summary: `Rejected return ${code}. No stock changed` }, db);
          return;
        }

        const { warehouseId } = entry.salesOrder;
        const [warehouse] = await db.$queryRaw<{ id: string }[]>`
          SELECT id FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
        if (!warehouse) throw new Rejected("The warehouse of this order is archived.");
        // Every stock change takes this lock, so the history adds up.
        await db.$queryRaw`SELECT id FROM product WHERE id IN (${Prisma.join(entry.items.map((item) => item.salesOrderItem.productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;

        const parts = await sentParts(organizationId, orderId, db);
        const today = new Date(todayIn(timezone));
        const named: string[] = [];
        for (const item of entry.items) {
          const { productId, product } = item.salesOrderItem;
          const condition = DISPOSITIONS.find(({ value }) => value === chosen.get(item.id)?.disposition)?.value;
          if (!condition) throw new Rejected(`Choose what happens to ${product.name}.`);

          // The batch the inspector saw goes first, then the one that expires first.
          const batch = chosen.get(item.id)!.batch;
          const own = parts.filter((part) => part.itemId === item.salesOrderItemId).sort((a, b) => Number(b.batchNumber === batch) - Number(a.batchNumber === batch));
          let left = item.quantity;
          for (const part of own) {
            if (left.lte(0)) break;
            const quantity = Prisma.Decimal.min(left, part.quantity);
            left = left.minus(quantity);
            if (condition === "AVAILABLE" && part.expiryDate && part.expiryDate < today) {
              throw new Rejected(`${product.name}: batch ${part.batchNumber} has expired and cannot be restocked as available. Quarantine it or mark it damaged.`);
            }

            const column = CONDITION_COLUMN[condition];
            await db.stock.update({ where: { id: part.stockId, organizationId }, data: { [column]: { increment: quantity } } });
            const { _sum } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true, damaged: true, quarantined: true } });
            await db.stockMovement.create({
              data: {
                organizationId,
                warehouseId,
                productId,
                batchNumber: part.batchNumber,
                expiryDate: part.expiryDate,
                userId,
                type: "RETURN",
                condition,
                dispatchId: part.dispatchId,
                quantity,
                balance: _sum[column] ?? 0,
                unitCost: product.costPrice,
              },
            });
          }
          if (left.gt(0)) throw new Rejected(`${product.name}: more is coming back than was sent.`);
          await db.salesReturnItem.update({ where: { id: item.id }, data: { disposition: condition } });

          // Restocked units can be sold again. Set aside ones are only marked as returned.
          const ids = chosen.get(item.id)!.serialIds;
          if (item.quantity.lt(ids.length)) throw new Rejected(`${product.name}: more serial numbers are named than units came back.`);
          const serials = await moveSerials(db, { organizationId, productId, warehouseId, ids, from: ["SOLD"], data: { status: condition === "AVAILABLE" ? "IN_STOCK" : "RETURNED" } });
          if (!serials) throw new Rejected(`${product.name}: a chosen serial number is not marked as sold from this warehouse. Refresh the page.`);
          named.push(...serials);
        }

        await db.salesReturn.update({ where: { id, organizationId }, data: { status: "COMPLETED", ...decided } });
        await writeAudit(member, { ...audit, summary: `Completed return ${code}, the goods are back in stock${serialNote(named)}` }, db);
      },
      { timeout: 30_000 },
    );
    return Response.json({ success: true, id });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not ${action} a return: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error(`Could not ${action} return`, error);
    return refuse("We could not save this. No stock was changed. Please try again.", 500);
  }
}
