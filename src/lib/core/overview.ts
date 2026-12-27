import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { periodOf, type ActivityDay, type Overview } from "@/lib/overview";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";

const { sql, empty } = Prisma;

/** The numbers and the chart on the dashboard's home page, for a period and optionally one warehouse. */
export async function getOverview({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<Overview> {
  const { from, to } = periodOf(params.get("from"), params.get("to"), todayIn(timezone));
  const warehouses = await prisma.warehouse.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  // Only a warehouse of this organization counts. Anything else means all of them.
  const warehouse = warehouses.find(({ id }) => id === params.get("warehouse"))?.id ?? "";

  const [products, [{ total: newProducts }], activity] = await Promise.all([
    prisma.product.count({ where: { organizationId, status: "ACTIVE", ...(warehouse && { stock: { some: { warehouseId: warehouse } } }) } }),
    prisma.$queryRaw<[{ total: number }]>`
      SELECT COUNT(*)::int AS total FROM product p
      WHERE p."organizationId" = ${organizationId} AND p.status = 'ACTIVE'
        AND (p."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timezone})::date BETWEEN ${from}::date AND ${to}::date
        ${warehouse ? sql`AND EXISTS (SELECT 1 FROM stock s WHERE s."productId" = p.id AND s."warehouseId" = ${warehouse})` : empty}`,
    // Changes are counted, not added up: kilograms and pieces do not make one number.
    // A changed condition, such as "damaged", stays in the building, so it is neither in nor out.
    prisma.$queryRaw<ActivityDay[]>`
      SELECT day::text AS date, COUNT(*) FILTER (WHERE quantity > 0)::int AS in, COUNT(*) FILTER (WHERE quantity < 0)::int AS out
      FROM (
        SELECT (m."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timezone})::date AS day, m.quantity
        FROM stock_movement m LEFT JOIN stock_adjustment a ON a.id = m."adjustmentId"
        WHERE m."organizationId" = ${organizationId} AND (a.kind IS NULL OR a.kind <> 'CONDITION')
          ${warehouse ? sql`AND m."warehouseId" = ${warehouse}` : empty}
      ) changes
      WHERE day BETWEEN ${from}::date AND ${to}::date
      GROUP BY day ORDER BY day`,
  ]);

  return { products, newProducts, from, to, warehouse, warehouses, activity };
}
