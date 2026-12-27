import { Prisma } from "@/generated/prisma/client";
import type { PurchaseOrderStatus } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { orderCode } from "@/lib/purchase-order";
import { receiptCode, type ReceiveInput, type ReceivingDetails, type ReceivingList } from "@/lib/receiving";
import { todayIn } from "@/lib/stock";

const { sql, empty } = Prisma;

/** Orders with something still to come. */
export const OPEN_STATUSES: PurchaseOrderStatus[] = ["ORDERED", "PARTIALLY_RECEIVED"];

type Row = { id: string; orderId: string; number: number; orderNumber: number; supplier: string; status: PurchaseOrderStatus; date: Date | null; detail: string };

/** Either the orders waiting for goods (soonest first) or the deliveries already booked in (newest first). No prices: warehouse staff read this. */
export async function listReceiving({ organizationId }: ApiMember, params: URLSearchParams): Promise<ReceivingList> {
  const received = params.get("view") === "received";
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const digits = /^(?:(?:po|grn)-?)?0*(\d{1,9})$/.exec(search)?.[1];
  const matches = search
    ? sql`AND (POSITION(${search} IN LOWER(s.name)) > 0 ${digits ? sql`OR o.number = ${Number(digits)} ${received ? sql`OR r.number = ${Number(digits)}` : empty}` : empty})`
    : empty;

  const from = received
    ? sql`FROM goods_receipt r
        JOIN purchase_order o ON o.id = r."purchaseOrderId" AND o."organizationId" = r."organizationId"
        JOIN supplier s ON s.id = o."supplierId"
        JOIN warehouse w ON w.id = r."warehouseId"
        WHERE r."organizationId" = ${organizationId} ${matches}`
    : sql`FROM purchase_order o
        JOIN supplier s ON s.id = o."supplierId"
        WHERE o."organizationId" = ${organizationId} AND o.status IN ('ORDERED', 'PARTIALLY_RECEIVED') ${matches}`;

  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`SELECT COUNT(*)::int AS total ${from}`;
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const bySupplier = params.get("sort") === "supplier";
  const down = params.get("dir") === "desc";
  const direction = down ? sql`DESC` : sql`ASC`;
  // Deliveries are newest first until the date column is turned around.
  const byDate = received ? sql`r."createdAt" ${params.get("sort") === "date" && !down ? sql`ASC` : sql`DESC`}` : sql`o."expectedDate" ${direction} NULLS LAST, o.number`;
  const order = bySupplier ? sql`LOWER(s.name) ${direction}, o.number` : byDate;

  const rows = await prisma.$queryRaw<Row[]>`
    SELECT ${
      received
        ? sql`r.id, o.id AS "orderId", r.number, o.number AS "orderNumber", s.name AS supplier, o.status::text AS status, r."createdAt" AS date, w.name AS detail`
        : sql`o.id, o.id AS "orderId", o.number, o.number AS "orderNumber", s.name AS supplier, o.status::text AS status, o."expectedDate" AS date,
            (SELECT COUNT(*) FROM purchase_order_item i WHERE i."purchaseOrderId" = o.id)::text AS detail`
    }
    ${from} ORDER BY ${order} LIMIT ${take} OFFSET ${skip}`;

  return {
    rows: rows.map(({ number, date, ...row }) => ({ ...row, code: received ? receiptCode(number) : orderCode(number), date: date?.toISOString() ?? null })),
    total,
    page,
    pages,
  };
}

/** What is on an order, how much has arrived, and what is still to come. Null when the order never went to the supplier. */
export async function getReceiving({ organizationId, timezone }: ApiMember, orderId: string, db: Prisma.TransactionClient = prisma): Promise<ReceivingDetails | null> {
  const order = await db.purchaseOrder.findFirst({
    where: { id: orderId, organizationId, orderedAt: { not: null } },
    include: {
      supplier: { select: { name: true } },
      items: { orderBy: { product: { name: "asc" } }, include: { product: { select: { name: true, sku: true, image: true, unit: true, tracksExpiry: true, tracksSerial: true, units: { orderBy: { factor: "asc" }, select: { id: true, name: true, factor: true } } } } } },
      receipts: {
        orderBy: { number: "desc" },
        include: { warehouse: { select: { name: true } }, user: { select: { name: true } }, items: { include: { product: { select: { name: true, unit: true } } } } },
      },
    },
  });
  if (!order) return null;

  const warehouses = await db.warehouse.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const zero = new Prisma.Decimal(0);
  const delivered = order.receipts.flatMap(({ items }) => items);

  return {
    order: { id: order.id, number: order.number, supplier: order.supplier.name, status: order.status, expectedDate: order.expectedDate?.toISOString() ?? null },
    lines: order.items.map(({ productId, product, quantity }) => {
      const received = delivered.filter((item) => item.productId === productId).reduce((sum, item) => sum.plus(item.quantity).plus(item.damaged), zero);
      const units = product.units.map((unit) => ({ ...unit, factor: unit.factor.toString() }));
      return { productId, ...product, units, ordered: quantity.toString(), received: received.toString(), remaining: Prisma.Decimal.max(0, quantity.minus(received)).toString() };
    }),
    warehouses,
    receipts: order.receipts.map(({ id, number, warehouse, user, createdAt, note, items }) => ({
      id,
      number,
      warehouse: warehouse.name,
      user: user.name,
      createdAt: createdAt.toISOString(),
      note,
      items: items.map(({ product, quantity, damaged, batchNumber }) => ({ ...product, quantity: quantity.toString(), damaged: damaged.toString(), batchNumber })),
    })),
    today: todayIn(timezone),
  };
}

/** Reads the request body without trusting its shape. */
export async function readReceiveInput(request: Request): Promise<ReceiveInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines.slice(0, 200) : [];

  return {
    requestId: text(body?.requestId),
    warehouseId: text(body?.warehouseId),
    note: text(body?.note),
    lines: lines.map((line) => {
      const { productId, unitId, quantity, damaged, batchNumber, expiryDate, serials } = (line ?? {}) as Record<string, unknown>;
      return { productId: text(productId), unitId: text(unitId), quantity: text(quantity), damaged: text(damaged), batchNumber: text(batchNumber).toUpperCase(), expiryDate: text(expiryDate), serials: text(serials).slice(0, 100_000) };
    }),
  };
}
