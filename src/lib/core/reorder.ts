import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { DEFAULT_LEAD_DAYS, SAFETY_DAYS } from "@/lib/insights";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import type { ReorderItem, ReorderList, ReorderSupplier } from "@/lib/reorder";
import { todayIn } from "@/lib/stock";

const { sql, empty } = Prisma;

type ReorderRow = Omit<ReorderItem, "supplier">;

/** How far back demand is measured, and the fewest days it is averaged over, so one early sale does not inflate it. */
const DEMAND_DAYS = 90;
const MIN_HISTORY_DAYS = 30;

type Calendar = { today: string; timezone: string };

/** Rounded up: whole for units sold whole, else 3 decimals. */
const roundedUp = (value: Prisma.Sql) => sql`CASE WHEN p.unit::text IN ('PIECE', 'PAIR', 'PACK', 'BOX') THEN CEIL(${value}) ELSE CEIL((${value}) * 1000) / 1000 END`;

/**
 * Products at or below their reorder point (the rule is in lib/reorder.ts). Expired stock is not counted as available.
 * "Incoming" is stock in transit plus what is on orders already placed, so nothing is ordered twice.
 */
const dueProducts = (organizationId: string, { today, timezone }: Calendar) => sql`
  SELECT * FROM (
  SELECT p.id, p.name, p.sku, p.barcode, p.image, p.unit::text AS unit, p."minStock", p."maxStock",
    COALESCE(t.available, 0) AS available,
    COALESCE(t."inTransit", 0) + COALESCE(o.quantity, 0) AS incoming,
    COALESCE(t.available, 0) + COALESCE(t."inTransit", 0) + COALESCE(o.quantity, 0) AS "onHand",
    COALESCE(s.sent, 0) / h.days AS "dailyDemand",
    l.days AS "leadDays",
    ${roundedUp(sql`COALESCE(s.sent, 0) * l.days / h.days`)} AS "leadDemand",
    GREATEST(p."minStock", ${roundedUp(sql`COALESCE(s.sent, 0) * (l.days + ${SAFETY_DAYS}::int) / h.days`)}) AS "reorderPoint"
  FROM product p
  LEFT JOIN (
    -- Only dispatches and customer returns point at a parcel.
    SELECT m."productId", GREATEST(0, -SUM(m.quantity)) AS sent
    FROM stock_movement m JOIN dispatch d ON d.id = m."dispatchId"
    WHERE m."organizationId" = ${organizationId} AND m.type IN ('DISPATCH', 'RETURN')
      AND d."sentAt" >= ((${today}::date - ${DEMAND_DAYS - 1}::int)::timestamp AT TIME ZONE ${timezone}) AT TIME ZONE 'UTC'
    GROUP BY m."productId"
  ) s ON s."productId" = p.id
  LEFT JOIN LATERAL (
    SELECT LEAST(${DEMAND_DAYS}::int, GREATEST(${MIN_HISTORY_DAYS}::int, ${today}::date - MIN(m."createdAt")::date + 1)) AS days
    FROM stock_movement m WHERE m."organizationId" = ${organizationId} AND m."productId" = p.id AND m.quantity > 0
  ) h ON TRUE
  CROSS JOIN LATERAL (
    SELECT COALESCE((
      SELECT su."deliveryDays" FROM supplier_product sp JOIN supplier su ON su.id = sp."supplierId"
      WHERE sp."organizationId" = ${organizationId} AND sp."productId" = p.id AND su.status = 'ACTIVE'
      ORDER BY sp.price, sp."supplierId" LIMIT 1
    ), ${DEFAULT_LEAD_DAYS}::int) AS days
  ) l
  LEFT JOIN (
    SELECT "productId",
      SUM(available) FILTER (WHERE "expiryDate" IS NULL OR "expiryDate" >= ${today}::date) AS available,
      SUM("inTransit") AS "inTransit"
    FROM stock WHERE "organizationId" = ${organizationId} GROUP BY "productId"
  ) t ON t."productId" = p.id
  LEFT JOIN (
    SELECT i."productId", SUM(GREATEST(0, i.quantity - COALESCE(d.delivered, 0))) AS quantity
    FROM purchase_order_item i
    JOIN purchase_order po ON po.id = i."purchaseOrderId" AND po."organizationId" = i."organizationId"
    LEFT JOIN (
      SELECT gr."purchaseOrderId", gi."productId", SUM(gi.quantity + gi.damaged) AS delivered
      FROM goods_receipt_item gi JOIN goods_receipt gr ON gr.id = gi."receiptId"
      WHERE gi."organizationId" = ${organizationId}
      GROUP BY gr."purchaseOrderId", gi."productId"
    ) d ON d."purchaseOrderId" = i."purchaseOrderId" AND d."productId" = i."productId"
    WHERE i."organizationId" = ${organizationId} AND po.status IN ('ORDERED', 'PARTIALLY_RECEIVED')
    GROUP BY i."productId"
  ) o ON o."productId" = p.id
  WHERE p."organizationId" = ${organizationId} AND p.status = 'ACTIVE'
  ) d WHERE d."onHand" <= d."reorderPoint"`;

/** Null when no maximum is set, so there is nothing to suggest. */
const suggestion = sql`CASE WHEN r."maxStock" IS NULL THEN NULL ELSE GREATEST(0, GREATEST(r."maxStock" + r."leadDemand", r."reorderPoint") - r."onHand") END`;

/** How much to order of each product that is running low, by product id. */
export async function suggestedQuantities({ organizationId, timezone }: ApiMember) {
  const rows = await prisma.$queryRaw<{ id: string; suggested: string }[]>`
    SELECT r.id, TRIM_SCALE(${suggestion})::text AS suggested
    FROM (${dueProducts(organizationId, { today: todayIn(timezone), timezone })}) r WHERE ${suggestion} > 0`;
  return new Map(rows.map(({ id, suggested }) => [id, suggested]));
}

/**
 * The products that need ordering, for this organization only. Search, sort and pages are read from the address.
 * Every value that reaches the SQL is a bound parameter, and the sort column is picked from a fixed list.
 */
export async function listReorder({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<ReorderList> {
  const today = todayIn(timezone);
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const bySuggestion = params.get("sort") === "suggested";
  const direction = params.get("dir") === "desc" ? sql`DESC` : sql`ASC`;

  const dueStock = dueProducts(organizationId, { today, timezone });

  const from = sql`FROM (${dueStock}) r`;
  const wanted = sql`TRUE
    ${search ? sql`AND (POSITION(${search} IN LOWER(r.name)) > 0 OR POSITION(${search} IN LOWER(r.sku)) > 0 OR POSITION(${search} IN LOWER(COALESCE(r.barcode, ''))) > 0)` : empty}`;

  const [{ total, due, out, noMaximum }] = await prisma.$queryRaw<{ total: number; due: number; out: number; noMaximum: number }[]>`
    SELECT COUNT(*) FILTER (WHERE ${wanted})::int AS total,
      COUNT(*)::int AS due,
      COUNT(*) FILTER (WHERE r.available = 0)::int AS out,
      COUNT(*) FILTER (WHERE r."maxStock" IS NULL)::int AS "noMaximum"
    ${from}`;

  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const order = bySuggestion ? sql`${suggestion} ${direction} NULLS LAST` : sql`LOWER(r.name) ${direction}`;

  const rows = await prisma.$queryRaw<ReorderRow[]>`
    SELECT r.id, r.name, r.sku, r.image, r.unit,
      TRIM_SCALE(r."minStock")::text AS "minStock",
      TRIM_SCALE(r."maxStock")::text AS "maxStock",
      TRIM_SCALE(r.available)::text AS available,
      TRIM_SCALE(r.incoming)::text AS incoming,
      TRIM_SCALE(r."onHand")::text AS "onHand",
      TRIM_SCALE(r."reorderPoint")::text AS "reorderPoint",
      TRIM_SCALE(ROUND(r."dailyDemand", 2))::text AS "dailyDemand",
      r."leadDays",
      TRIM_SCALE(${suggestion})::text AS suggested
    ${from} WHERE ${wanted} ORDER BY ${order}, r.id LIMIT ${take} OFFSET ${skip}`;

  /** The cheapest active supplier of each product on this page. Cheapest first, so the first one per product wins. */
  const offers = await prisma.supplierProduct.findMany({
    where: { organizationId, productId: { in: rows.map(({ id }) => id) }, supplier: { status: "ACTIVE" } },
    orderBy: [{ price: "asc" }, { supplierId: "asc" }],
    select: { productId: true, price: true, supplier: { select: { id: true, name: true, deliveryDays: true } } },
  });
  const cheapest = new Map<string, ReorderSupplier>();
  for (const offer of offers) {
    if (cheapest.has(offer.productId)) continue;
    cheapest.set(offer.productId, { id: offer.supplier.id, name: offer.supplier.name, price: offer.price.toString(), deliveryDays: offer.supplier.deliveryDays });
  }

  return {
    items: rows.map((row) => ({ ...row, supplier: cheapest.get(row.id) ?? null })),
    total,
    page,
    pages,
    counts: { due, out, noMaximum },
  };
}
