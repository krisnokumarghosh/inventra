import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { getUserSession } from "@/lib/core/session";
import { endExpiredTrials } from "@/lib/core/trial";
import { prisma } from "@/lib/prisma";
import { LATEST_ORGANIZATIONS, NEW_ORGANIZATION_DAYS, type PlatformOverview } from "@/lib/super-admin/overview";

/** Read only. Counts across every organization, for Super Admins. */
export async function GET() {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only a Super Admin can open this.", 403) : refuse(SIGNED_OUT, 401);
  }

  await endExpiredTrials();
  const since = new Date(Date.now() - NEW_ORGANIZATION_DAYS * 24 * 60 * 60 * 1000);
  const now = new Date();
  const starts = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1)));
  const inRange = { gte: starts[0] };
  const [newOrganizations, newUsers, payments] = await Promise.all([
    prisma.organization.findMany({ where: { createdAt: inRange }, select: { createdAt: true } }),
    prisma.user.findMany({ where: { createdAt: inRange }, select: { createdAt: true } }),
    prisma.planPayment.findMany({ where: { paidAt: inRange }, select: { paidAt: true, amount: true } }),
  ]);
  const month = (date: Date) => date.toISOString().slice(0, 7);
  const months = starts.map(month).map((key) => ({
    month: key,
    organizations: newOrganizations.filter((row) => month(row.createdAt) === key).length,
    users: newUsers.filter((row) => month(row.createdAt) === key).length,
    revenue: payments.filter((row) => month(row.paidAt) === key).reduce((sum, row) => sum + row.amount, 0),
  }));

  const [statuses, plans, recent, users, latest] = await Promise.all([
    prisma.organization.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.organization.groupBy({ by: ["plan"], _count: { _all: true } }),
    prisma.organization.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count(),
    prisma.organization.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: LATEST_ORGANIZATIONS,
      select: { id: true, name: true, email: true, plan: true, status: true, createdAt: true },
    }),
  ]);

  const ofStatus = (status: "ACTIVE" | "SUSPENDED") => statuses.find((row) => row.status === status)?._count._all ?? 0;
  const ofPlan = (plan: "STARTER" | "GROWTH" | "SCALE") => plans.find((row) => row.plan === plan)?._count._all ?? 0;
  const active = ofStatus("ACTIVE");
  const suspended = ofStatus("SUSPENDED");

  const overview: PlatformOverview = {
    organizations: { total: active + suspended, active, suspended, recent },
    users,
    months,
    plans: { STARTER: ofPlan("STARTER"), GROWTH: ofPlan("GROWTH"), SCALE: ofPlan("SCALE") },
    latest: latest.map(({ createdAt, ...row }) => ({ ...row, createdAt: createdAt.toISOString() })),
  };

  return Response.json(overview);
}
