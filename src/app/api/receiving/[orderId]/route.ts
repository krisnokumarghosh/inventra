import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { OPEN_STATUSES, getReceiving, readReceiveInput } from "@/lib/core/receiving";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { orderCode } from "@/lib/purchase-order";
import { arrived, canReceive, inBaseUnits, receiptCode, receiveErrors, thousandths } from "@/lib/receiving";
import { parseSerials } from "@/lib/serial";

const NOT_FOUND = "We could not find this order.";

export async function GET(_request: Request, { params }: RouteContext<"/api/receiving/[orderId]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("receiving")?.roles.includes(member.role)) return refuse("Your role cannot open receiving.", 403);

  const details = await getReceiving(member, (await params).orderId);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Books a delivery into one warehouse: the receipt, the stock, its history and the order status change together or not at all. */
export async function POST(request: Request, { params }: RouteContext<"/api/receiving/[orderId]">) {
  const { orderId } = await params;
  const member = await requireEditor(canReceive, { action: "receiving.receive", entity: "purchaseOrder", entityId: orderId, summary: "Tried to receive a delivery" }, "Your role cannot receive goods.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const input = await readReceiveInput(request);
  const { requestId, warehouseId, note } = input;
  if (!/^[\w-]{8,64}$/.test(requestId)) return refuse("Refresh the page and try again.", 400);

  try {
    return await prisma.$transaction(
      async (db) => {
        // Locked until the end: two deliveries of one order, or a delivery and a cancel, wait for each other.
        const [locked] = await db.$queryRaw<{ number: number }[]>`SELECT number FROM purchase_order WHERE id = ${orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
        if (!locked) return refuse(NOT_FOUND, 404);
        // Also for receipt numbers, which count up across all orders of the organization.
        await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
        if (await db.goodsReceipt.findFirst({ where: { organizationId, requestId }, select: { id: true } })) return Response.json({ success: true });

        const details = await getReceiving(member, orderId, db);
        if (!details || !OPEN_STATUSES.includes(details.order.status)) return refuse("Nothing more can be received on this order. Refresh the page.", 409);

        const [warehouse] = await db.$queryRaw<{ name: string }[]>`
          SELECT name FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
        const errors = receiveErrors({ ...input, warehouseId: warehouse ? warehouseId : "" }, details.lines, details.today);
        if (!warehouse || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

        // Sorted, so two deliveries with the same products lock them in the same order.
        // From here on every quantity is in the product's own unit, whatever pack it was typed in.
        const lines = input.lines
          .filter(arrived)
          .map((line) => {
            const factor = details.lines.find(({ productId }) => productId === line.productId)!.units.find(({ id }) => id === line.unitId)?.factor ?? "1";
            return { ...line, quantity: line.quantity && inBaseUnits(line.quantity, factor)!, damaged: line.damaged && inBaseUnits(line.damaged, factor)!, serials: parseSerials(line.serials) };
          })
          .sort((a, b) => a.productId.localeCompare(b.productId));
        await db.$queryRaw`SELECT id FROM product WHERE id IN (${Prisma.join(lines.map(({ productId }) => productId))}) AND "organizationId" = ${organizationId} ORDER BY id FOR NO KEY UPDATE`;
        const prices = new Map((await db.purchaseOrderItem.findMany({ where: { organizationId, purchaseOrderId: orderId }, select: { productId: true, unitPrice: true } })).map((item) => [item.productId, item.unitPrice]));

        const places = [];
        const lineErrors: Record<string, { expiryDate?: string; serials?: string }> = {};
        for (const line of lines) {
          const { tracksExpiry, tracksSerial } = details.lines.find(({ productId }) => productId === line.productId)!;
          if (!tracksSerial) line.serials = [];
          else if (line.serials.length > 0) {
            // Checked under the product lock, so two deliveries cannot record the same number.
            const taken = await db.serialNumber.findFirst({ where: { organizationId, productId: line.productId, serial: { in: line.serials } }, select: { serial: true } });
            if (taken) lineErrors[line.productId] = { serials: `Serial number ${taken.serial} is already recorded for this product.` };
          }
          const batchNumber = tracksExpiry ? line.batchNumber : "";
          const expiryDate = tracksExpiry ? new Date(line.expiryDate) : null;
          const known = await db.stock.findFirst({ where: { organizationId, productId: line.productId, batchNumber }, select: { expiryDate: true } });
          if (known && known.expiryDate?.getTime() !== expiryDate?.getTime()) lineErrors[line.productId] = { ...lineErrors[line.productId], expiryDate: "This batch already has another expiry date." };
          places.push({ line, batchNumber, expiryDate });
        }
        if (Object.keys(lineErrors).length > 0) return refuse("Check the highlighted fields.", 400, { line: lineErrors });

        const last = await db.goodsReceipt.aggregate({ where: { organizationId }, _max: { number: true } });
        const number = (last._max.number ?? 0) + 1;
        const receipt = await db.goodsReceipt.create({
          data: { organizationId, number, purchaseOrderId: orderId, warehouseId, userId, requestId, note: note || null },
          select: { id: true },
        });

        for (const { line, batchNumber, expiryDate } of places) {
          const { productId } = line;
          const quantity = line.quantity || "0";
          const damaged = line.damaged || "0";
          if (line.serials.length > 0) await db.serialNumber.createMany({ data: line.serials.map((serial) => ({ organizationId, productId, warehouseId, serial })) });
          await db.goodsReceiptItem.create({ data: { organizationId, receiptId: receipt.id, productId, batchNumber, expiryDate, quantity, damaged } });
          await db.stock.upsert({
            where: { warehouseId_productId_batchNumber: { warehouseId, productId, batchNumber } },
            create: { organizationId, warehouseId, productId, batchNumber, expiryDate, available: quantity, damaged },
            update: { available: { increment: quantity }, damaged: { increment: damaged } },
          });

          const { _sum: totals } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true, damaged: true } });
          const movement = { organizationId, warehouseId, productId, batchNumber, expiryDate, userId, type: "RECEIPT" as const, receiptId: receipt.id, unitCost: prices.get(productId)! };
          const changes = [
            { condition: "AVAILABLE" as const, quantity, balance: totals.available ?? 0 },
            { condition: "DAMAGED" as const, quantity: damaged, balance: totals.damaged ?? 0 },
          ].filter((change) => Number(change.quantity) > 0);
          await db.stockMovement.createMany({ data: changes.map((change) => ({ ...movement, ...change })) });
        }

        const complete = details.lines.every((open) => {
          const line = lines.find(({ productId }) => productId === open.productId);
          return thousandths(open.remaining) <= (line ? thousandths(line.quantity) + thousandths(line.damaged) : 0);
        });
        await db.purchaseOrder.update({ where: { id: orderId, organizationId }, data: { status: complete ? "RECEIVED" : "PARTIALLY_RECEIVED" } });

        const broken = lines.filter(({ damaged }) => Number(damaged) > 0).length;
        const summary = `Received ${receiptCode(number)} for ${orderCode(locked.number)} in ${warehouse.name}: ${lines.length} ${lines.length === 1 ? "product" : "products"}${broken > 0 ? `, damaged goods on ${broken}` : ""}${complete ? ", order complete" : ""}`;
        await writeAudit(member, { action: "receiving.receive", entity: "purchaseOrder", entityId: orderId, summary }, db);
        return Response.json({ success: true }, { status: 201 });
      },
      // A large delivery writes several rows per product.
      { timeout: 30_000 },
    );
  } catch (error) {
    console.error("Could not receive delivery", error);
    return refuse("We could not save this delivery. Nothing was added to stock. Please try again.", 500);
  }
}
