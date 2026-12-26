import type { ApiMember } from "@/lib/core/member";
import { ACTIVITY_DAYS, NEW_PRODUCT_DAYS, type ActivityDay, type Overview } from "@/lib/overview";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";

/** The numbers and the chart on the dashboard's home page. */
export async function getOverview({ organizationId, timezone }: ApiMember): Promise<Overview> {
  const today = todayIn(timezone);
  const products = { organizationId, status: "ACTIVE" } as const;

  const [total, newProducts, activity] = await Promise.all([
    prisma.product.count({ where: products }),
    prisma.product.count({ where: { ...products, createdAt: { gte: new Date(Date.now() - NEW_PRODUCT_DAYS * 86_400_000) } } }),
    // Changes are counted, not added up: kilograms and pieces do not make one number.
    // A changed condition, such as "damaged", stays in the building, so it is neither in nor out.
    prisma.$queryRaw<ActivityDay[]>`
      SELECT day::text AS date, COUNT(*) FILTER (WHERE quantity > 0)::int AS in, COUNT(*) FILTER (WHERE quantity < 0)::int AS out
      FROM (
        SELECT (m."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${timezone})::date AS day, m.quantity
        FROM stock_movement m LEFT JOIN stock_adjustment a ON a.id = m."adjustmentId"
        WHERE m."organizationId" = ${organizationId} AND (a.kind IS NULL OR a.kind <> 'CONDITION')
      ) changes
      WHERE day > ${today}::date - ${ACTIVITY_DAYS}::int
      GROUP BY day ORDER BY day`,
  ]);

  return { products: total, newProducts, today, activity };
}
