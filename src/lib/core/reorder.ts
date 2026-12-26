import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/list";
import { prisma } from "@/lib/prisma";
import type { ReorderItem, ReorderList, ReorderSupplier } from "@/lib/reorder";
import { todayIn } from "@/lib/stock";

const { sql, empty } = Prisma;

type ReorderRow = Omit<ReorderItem, "supplier">;

/**
 * The products that need ordering, for this organization only. Search, sort and pages are read from the address.
 * Every value that reaches the SQL is a bound parameter, and the sort column is picked from a fixed list.
 */
export async function listReorder({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<ReorderList> {
  const today = todayIn(timezone);
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const bySuggestion = params.get("sort") === "suggested";
  const direction = params.get("dir") === "desc" ? sql`DESC` : sql`ASC`;

  /** Products at or below their minimum. Expired stock is not counted as available; stock in transit is. */
  const dueStock = sql`
    SELECT p.id, p.name, p.sku, p.barcode, p.image, p.unit::text AS unit, p."minStock", p."maxStock",
      COALESCE(t.available, 0) AS available, COALESCE(t."inTransit", 0) AS "inTransit",
      COALESCE(t.available, 0) + COALESCE(t."inTransit", 0) AS "onHand"
    FROM product p
    LEFT JOIN (
      SELECT "productId",
        SUM(available) FILTER (WHERE "expiryDate" IS NULL OR "expiryDate" >= ${today}::date) AS available,
        SUM("inTransit") AS "inTransit"
      FROM stock WHERE "organizationId" = ${organizationId} GROUP BY "productId"
    ) t ON t."productId" = p.id
    WHERE p."organizationId" = ${organizationId} AND p.status = 'ACTIVE'
      AND COALESCE(t.available, 0) + COALESCE(t."inTransit", 0) <= p."minStock"`;

  const from = sql`FROM (${dueStock}) r`;
  const wanted = sql`TRUE
    ${search ? sql`AND (POSITION(${search} IN LOWER(r.name)) > 0 OR POSITION(${search} IN LOWER(r.sku)) > 0 OR POSITION(${search} IN LOWER(COALESCE(r.barcode, ''))) > 0)` : empty}`;
  /** Null when no maximum is set, so there is nothing to suggest. */
  const suggestion = sql`CASE WHEN r."maxStock" IS NULL THEN NULL ELSE GREATEST(0, r."maxStock" - r."onHand") END`;

  const [{ total, due, out, noMaximum }] = await prisma.$queryRaw<{ total: number; due: number; out: number; noMaximum: number }[]>`
    SELECT COUNT(*) FILTER (WHERE ${wanted})::int AS total,
      COUNT(*)::int AS due,
      COUNT(*) FILTER (WHERE r."onHand" = 0)::int AS out,
      COUNT(*) FILTER (WHERE r."maxStock" IS NULL)::int AS "noMaximum"
    ${from}`;

  const { page, pages, skip, take } = pageOf(params.get("page"), total);
  const order = bySuggestion ? sql`${suggestion} ${direction} NULLS LAST` : sql`LOWER(r.name) ${direction}`;

  const rows = await prisma.$queryRaw<ReorderRow[]>`
    SELECT r.id, r.name, r.sku, r.image, r.unit,
      TRIM_SCALE(r."minStock")::text AS "minStock",
      TRIM_SCALE(r."maxStock")::text AS "maxStock",
      TRIM_SCALE(r.available)::text AS available,
      TRIM_SCALE(r."inTransit")::text AS "inTransit",
      TRIM_SCALE(r."onHand")::text AS "onHand",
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
