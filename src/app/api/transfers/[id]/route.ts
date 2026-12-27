import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { moveSerials, serialNote } from "@/lib/core/serials";
import { getTransfer, readTransferAction } from "@/lib/core/transfers";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { thousandths } from "@/lib/receiving";
import { todayIn } from "@/lib/stock";
import { TRANSFER_ACTIONS, arrivalErrors, serialsArriving, transferCode } from "@/lib/transfer";

const NOT_FOUND = "We could not find this transfer.";
const MOVED_ON = "This transfer has changed in the meantime. Refresh the page and try again.";

export async function GET(_request: Request, { params }: RouteContext<"/api/transfers/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("transfers")?.roles.includes(member.role)) return refuse("Your role cannot open transfers.", 403);

  const details = await getTransfer(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {
  constructor(
    message: string,
    readonly errors?: object,
  ) {
    super(message);
  }
}

/** Moves a transfer to its next step. Stock, history, status and audit entry change together or not at all. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/transfers/[id]">) {
  const { id } = await params;
  const { action, lines, serialIds } = await readTransferAction(request);
  if (!Object.hasOwn(TRANSFER_ACTIONS, action)) return refuse("Choose what to do with this transfer.", 400);

  const step = TRANSFER_ACTIONS[action];
  const audit = { action: `transfer.${action}`, entity: "transfer" as const, entityId: id };
  const member = await requireEditor(step.allowed, { ...audit, summary: `Tried to ${action} a transfer` }, `Your role cannot ${action} transfers.`);
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;

  try {
    await prisma.$transaction(
      async (db) => {
        // Locked until the end, so two people cannot take the same step twice.
        await db.$queryRaw`SELECT id FROM stock_transfer WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
        const transfer = await db.stockTransfer.findFirst({
          where: { id, organizationId },
          include: { items: { include: { product: { select: { name: true, costPrice: true } } } }, fromWarehouse: { select: { name: true } }, toWarehouse: { select: { name: true } } },
        });
        if (!transfer) throw new Rejected(NOT_FOUND);
        if (!step.from.includes(transfer.status)) throw new Rejected(MOVED_ON);

        const { fromWarehouseId, toWarehouseId } = transfer;
        const items = [...transfer.items].sort((a, b) => a.productId.localeCompare(b.productId) || a.batchNumber.localeCompare(b.batchNumber));
        let status = transfer.status;
        let extra = "";

        if (action === "send" || action === "receive" || action === "close") {
          // Same lock order as other stock changes: warehouses, then products.
          const warehouses = await db.$queryRaw<{ id: string }[]>`
            SELECT id FROM warehouse WHERE id IN (${fromWarehouseId}, ${toWarehouseId}) AND "organizationId" = ${organizationId} AND status = 'ACTIVE' ORDER BY id FOR SHARE`;
          if (action !== "close" && warehouses.length < 2) throw new Rejected("One of the warehouses is archived.");
          await db.$queryRaw`SELECT id FROM product WHERE id IN (${Prisma.join(items.map(({ productId }) => productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;
        }

        /** Writes one history line, with what that warehouse holds of the product afterwards. */
        const record = async (warehouseId: string, item: (typeof items)[number], condition: "AVAILABLE" | "DAMAGED", quantity: Prisma.Decimal) => {
          const { _sum } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId: item.productId }, _sum: { available: true, damaged: true } });
          const { productId, batchNumber, expiryDate, product } = item;
          await db.stockMovement.create({
            data: {
              organizationId,
              warehouseId,
              productId,
              batchNumber,
              expiryDate,
              userId,
              type: "TRANSFER",
              transferId: id,
              condition,
              quantity,
              balance: (condition === "AVAILABLE" ? _sum.available : _sum.damaged) ?? 0,
              unitCost: product.costPrice,
            },
          });
        };

        /** The receiving warehouse's row for this batch. */
        const destination = (item: (typeof items)[number]) => ({
          warehouseId_productId_batchNumber: { warehouseId: toWarehouseId, productId: item.productId, batchNumber: item.batchNumber },
        });

        if (action === "approve") status = "APPROVED";
        if (action === "reject") status = "REJECTED";
        if (action === "cancel") status = "CANCELLED";

        if (action === "send") {
          const today = new Date(todayIn(timezone));
          for (const item of items) {
            const { productId, batchNumber, expiryDate, quantity, product } = item;
            const label = `${product.name}${batchNumber && `, batch ${batchNumber}`}`;
            if (expiryDate && expiryDate < today) throw new Rejected(`${label} has expired and cannot be sent. Cancel this transfer and make a new one.`);

            // Takes the stock only if enough is still there.
            const { count } = await db.stock.updateMany({
              where: { organizationId, warehouseId: fromWarehouseId, productId, batchNumber, available: { gte: quantity } },
              data: { available: { decrement: quantity } },
            });
            if (count === 0) throw new Rejected(`There is no longer enough of ${label} in ${transfer.fromWarehouse.name}.`);

            await db.stock.upsert({
              where: destination(item),
              create: { organizationId, warehouseId: toWarehouseId, productId, batchNumber, expiryDate, inTransit: quantity },
              update: { inTransit: { increment: quantity } },
            });
            await record(fromWarehouseId, item, "AVAILABLE", quantity.negated());
          }
          status = "IN_TRANSIT";
        }

        if (action === "receive") {
          const details = (await getTransfer(member, id, db))!;
          const entered = lines.filter(({ quantity, damaged }) => thousandths(quantity) + thousandths(damaged) !== 0 || Number.isNaN(thousandths(quantity) + thousandths(damaged)));
          const errors = arrivalErrors(entered, details.items);
          if (Object.keys(errors).length > 0) throw new Rejected("Check the highlighted fields.", errors);
          if (entered.length === 0) throw new Rejected("Enter what arrived for at least one product.");
          if (new Set(entered.map(({ itemId }) => itemId)).size !== entered.length) throw new Rejected(MOVED_ON);
          if (entered.some(({ itemId, expected }) => details.items.find((item) => item.id === itemId)?.remaining !== expected)) throw new Rejected(MOVED_ON);

          for (const item of items) {
            const line = entered.find(({ itemId }) => itemId === item.id);
            if (!line) continue;
            const good = new Prisma.Decimal(line.quantity || 0);
            const broken = new Prisma.Decimal(line.damaged || 0);
            await db.stock.update({
              where: destination(item),
              data: { inTransit: { decrement: good.plus(broken) }, available: { increment: good }, damaged: { increment: broken } },
            });
            await db.stockTransferItem.update({ where: { id: item.id, organizationId }, data: { received: { increment: good }, damaged: { increment: broken } } });
            if (good.gt(0)) await record(toWarehouseId, item, "AVAILABLE", good);
            if (broken.gt(0)) await record(toWarehouseId, item, "DAMAGED", broken);
          }

          // Under the product locks taken above. The named units now belong to the receiving warehouse.
          const moved: string[] = [];
          for (const { productId, product, options, needed } of serialsArriving(entered, details.items, details.serials)) {
            const ids = options.map((option) => option.id).filter((value) => serialIds.includes(value));
            if (ids.length !== needed) throw new Rejected(`Choose ${needed} serial ${needed === 1 ? "number" : "numbers"} for ${product}.`);
            const serials = await moveSerials(db, { organizationId, productId, warehouseId: fromWarehouseId, ids, from: ["IN_STOCK"], data: { warehouseId: toWarehouseId } });
            if (!serials) throw new Rejected(MOVED_ON);
            moved.push(...serials);
          }
          if (moved.length !== serialIds.length) throw new Rejected("A chosen serial number is no longer on record. Refresh the page.");

          const complete = details.items.every((item) => {
            const line = entered.find(({ itemId }) => itemId === item.id);
            return thousandths(item.remaining) <= thousandths(line?.quantity ?? "") + thousandths(line?.damaged ?? "");
          });
          status = complete ? "RECEIVED" : "PARTIALLY_RECEIVED";
          const damagedLines = entered.filter(({ damaged }) => Number(damaged) > 0).length;
          extra = `: ${entered.length} ${entered.length === 1 ? "line" : "lines"}${damagedLines > 0 ? `, damaged goods on ${damagedLines}` : ""}${complete ? ", everything arrived" : ""}${serialNote(moved)}`;
        }

        if (action === "close") {
          const written = [];
          for (const item of items) {
            const left = item.quantity.minus(item.received).minus(item.damaged).minus(item.missing);
            if (left.lte(0)) continue;
            await db.stock.update({ where: destination(item), data: { inTransit: { decrement: left } } });
            await db.stockTransferItem.update({ where: { id: item.id, organizationId }, data: { missing: { increment: left } } });
            written.push(`${left} of ${item.product.name}`);
          }
          status = "RECEIVED";
          extra = `, written off as missing: ${written.join(", ")}`;
        }

        await db.stockTransfer.update({ where: { id, organizationId }, data: { status } });
        const summary = `${step.done} transfer ${transferCode(transfer.number)} from ${transfer.fromWarehouse.name} to ${transfer.toWarehouse.name}${extra}`;
        await writeAudit(member, { ...audit, summary }, db);
      },
      // A large transfer writes several rows per product.
      { timeout: 30_000 },
    );
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Rejected) {
      if (error.message === NOT_FOUND) return refuse(NOT_FOUND, 404);
      if (error.errors) return refuse(error.message, 400, error.errors);
      await writeAudit(member, { ...audit, summary: `Could not ${action} a transfer: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error(`Could not ${action} transfer`, error);
    return refuse("We could not save this. No stock was changed. Please try again.", 500);
  }
}
