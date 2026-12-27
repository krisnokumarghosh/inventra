import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { PLANS } from "@/lib/billing";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import type { SubscriptionList } from "@/lib/super-admin/subscriptions";

/** Organizations per plan, revenue per currency, and plan payments, newest first unless sorted. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can open subscriptions.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const plan = PLANS.find((item) => item === params.get("plan"));
  const contains = { contains: search, mode: "insensitive" } as const;
  const where: Prisma.PlanPaymentWhereInput = {
    ...(plan ? { plan } : {}),
    ...(search ? { OR: [{ organization: { name: contains } }, { user: { name: contains } }, { user: { email: contains } }] } : {}),
  };

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const first: Prisma.PlanPaymentOrderByWithRelationInput =
    sort === "organization"
      ? { organization: { name: direction } }
      : sort === "amount"
        ? { amount: direction }
        : { paidAt: sort === "date" ? direction : "desc" };

  const [counts, sums, total] = await Promise.all([
    prisma.organization.groupBy({ by: ["plan"], _count: { _all: true } }),
    prisma.planPayment.groupBy({ by: ["currency"], _sum: { amount: true }, _count: { _all: true }, orderBy: { currency: "asc" } }),
    prisma.planPayment.count({ where }),
  ]);
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.planPayment.findMany({
    where,
    orderBy: [first, { id: "asc" }],
    skip,
    take,
    select: {
      id: true,
      plan: true,
      amount: true,
      currency: true,
      paidAt: true,
      emailedAt: true,
      organization: { select: { name: true } },
      user: { select: { name: true, email: true } },
    },
  });

  const list: SubscriptionList = {
    plans: PLANS.map((item) => ({ plan: item, organizations: counts.find((count) => count.plan === item)?._count._all ?? 0 })),
    revenue: sums.map((sum) => ({ currency: sum.currency, amount: sum._sum.amount ?? 0, payments: sum._count._all })),
    payments: rows.map((row) => ({
      id: row.id,
      organization: row.organization.name,
      paidBy: row.user,
      plan: row.plan,
      amount: row.amount,
      currency: row.currency,
      paidAt: row.paidAt.toISOString(),
      emailed: row.emailedAt !== null,
    })),
    total,
    page,
    pages,
  };

  return Response.json(list);
}
