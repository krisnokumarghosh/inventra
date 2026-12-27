import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { EXPORT_LIMIT, type DateRange, type PurchaseRow, type ReportKind, type ReportResult, type SalesRow, type StockRow } from "@/lib/report";
import { todayIn } from "@/lib/stock";

const { sql } = Prisma;

/** Rows to return: one page for the screen, or every row up to the export limit for CSV and print. */
async function windowOf(total: number, page: string | null, all: boolean) {
  const capped = total > EXPORT_LIMIT;
  if (all) return { page: 1, pages: 1, skip: 0, take: EXPORT_LIMIT, capped };
  return { ...(await pageOf(page, total)), capped };
}

/** Stock on hand, one line per product and warehouse. Expired stock is kept apart, as the stock list does. */
async function stockReport({ organizationId, timezone }: ApiMember, page: string | null, all: boolean): Promise<ReportResult> {
  const today = todayIn(timezone);
  const grouped = sql`
    SELECT p.name AS product, p.sku, p.unit::text AS unit, w.name AS warehouse,
      COALESCE(SUM(s.available) FILTER (WHERE s."expiryDate" IS NULL OR s."expiryDate" >= ${today}::date), 0)::text AS available,
      COALESCE(SUM(s.reserved), 0)::text AS reserved,
      COALESCE(SUM(s.damaged), 0)::text AS damaged,
      COALESCE(SUM(s.quarantined), 0)::text AS quarantined,
      COALESCE(SUM(s."inTransit"), 0)::text AS "inTransit",
      COALESCE(SUM(s.available) FILTER (WHERE s."expiryDate" < ${today}::date), 0)::text AS expired
    FROM stock s
    JOIN product p ON p.id = s."productId" AND p."organizationId" = s."organizationId"
    JOIN warehouse w ON w.id = s."warehouseId" AND w."organizationId" = s."organizationId"
    WHERE s."organizationId" = ${organizationId}
    GROUP BY p.id, p.name, p.sku, p.unit, w.id, w.name
    HAVING SUM(s.available + s.reserved + s.damaged + s.quarantined + s."inTransit") > 0`;

  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`SELECT COUNT(*)::int AS total FROM (${grouped}) g`;
  const { page: current, pages, skip, take, capped } = await windowOf(total, page, all);
  const rows = await prisma.$queryRaw<StockRow[]>`
    SELECT * FROM (${grouped}) g ORDER BY LOWER(g.product), g.sku, LOWER(g.warehouse) LIMIT ${take} OFFSET ${skip}`;

  return { kind: "stock", rows, total, page: current, pages, capped };
}

/** Orders placed in the date range, by the day they were created in the organization's time zone. */
async function purchaseReport({ organizationId, timezone }: ApiMember, range: DateRange, page: string | null, all: boolean): Promise<ReportResult> {
  const day = sql`((o."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${timezone})::date`;
  const grouped = sql`
    SELECT o.id, o.number, s.name AS supplier, o.status::text AS status,
      to_char(${day}, 'YYYY-MM-DD') AS "orderedOn", to_char(o."expectedDate", 'YYYY-MM-DD') AS "expectedOn",
      t.lines, t.total::text AS total
    FROM purchase_order o
    JOIN supplier s ON s.id = o."supplierId" AND s."organizationId" = o."organizationId"
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS lines, COALESCE(SUM(ROUND(quantity * "unitPrice", 2)), 0) AS total
      FROM purchase_order_item WHERE "purchaseOrderId" = o.id AND "organizationId" = ${organizationId}
    ) t
    WHERE o."organizationId" = ${organizationId} AND ${day} BETWEEN ${range.from}::date AND ${range.to}::date`;

  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`SELECT COUNT(*)::int AS total FROM (${grouped}) g`;
  const { page: current, pages, skip, take, capped } = await windowOf(total, page, all);
  const rows = await prisma.$queryRaw<PurchaseRow[]>`
    SELECT * FROM (${grouped}) g ORDER BY g.number DESC LIMIT ${take} OFFSET ${skip}`;

  return { kind: "purchase-orders", rows, total, page: current, pages, capped };
}

/** Customer orders placed in the date range, by the day they were created in the organization's time zone. */
async function salesReport({ organizationId, timezone }: ApiMember, range: DateRange, page: string | null, all: boolean): Promise<ReportResult> {
  const day = sql`((o."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${timezone})::date`;
  const grouped = sql`
    SELECT o.id, o.number, o."customerName" AS customer, w.name AS warehouse, o.status::text AS status,
      to_char(${day}, 'YYYY-MM-DD') AS "orderedOn", to_char(o."dueDate", 'YYYY-MM-DD') AS "dueOn",
      t.lines, t.total::text AS total
    FROM sales_order o
    JOIN warehouse w ON w.id = o."warehouseId" AND w."organizationId" = o."organizationId"
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS lines, COALESCE(SUM(ROUND(quantity * "unitPrice", 2)), 0) AS total
      FROM sales_order_item WHERE "salesOrderId" = o.id AND "organizationId" = ${organizationId}
    ) t
    WHERE o."organizationId" = ${organizationId} AND ${day} BETWEEN ${range.from}::date AND ${range.to}::date`;

  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`SELECT COUNT(*)::int AS total FROM (${grouped}) g`;
  const { page: current, pages, skip, take, capped } = await windowOf(total, page, all);
  const rows = await prisma.$queryRaw<SalesRow[]>`
    SELECT * FROM (${grouped}) g ORDER BY g.number DESC LIMIT ${take} OFFSET ${skip}`;

  return { kind: "sales-orders", rows, total, page: current, pages, capped };
}

/** One report for the organization of the signed-in member. Every query is filtered by that organization. */
export function loadReport(member: ApiMember, kind: ReportKind, range: DateRange, options: { page: string | null; all: boolean }): Promise<ReportResult> {
  if (kind === "stock") return stockReport(member, options.page, options.all);
  if (kind === "purchase-orders") return purchaseReport(member, range, options.page, options.all);
  return salesReport(member, range, options.page, options.all);
}
