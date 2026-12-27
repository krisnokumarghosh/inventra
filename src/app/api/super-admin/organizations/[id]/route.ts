import { PLAN_NAMES, PLANS, planLimit } from "@/lib/billing";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { usersUsed } from "@/lib/core/members";
import { endExpiredTrials } from "@/lib/core/trial";
import { USER_LIMITS } from "@/lib/member";
import { WAREHOUSE_LIMITS } from "@/lib/warehouse";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { TRIAL_DAYS, type OrganizationDetails } from "@/lib/super-admin/organizations";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = "We could not find this organization.";

export async function GET(request: Request, { params }: Context) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can see organizations.", 403) : refuse(SIGNED_OUT, 401);
  }

  const { id } = await params;
  await endExpiredTrials(id);
  const found = await prisma.organization.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      businessType: true,
      currency: true,
      timezone: true,
      brandColor: true,
      plan: true,
      status: true,
      createdAt: true,
      trialEndsAt: true,
      _count: { select: { members: true, products: true, warehouses: true, salesOrders: true } },
    },
  });
  if (!found) return refuse(NOT_FOUND, 404);

  const { _count, createdAt, trialEndsAt, ...organization } = found;
  const { page, pages, skip, take } = await pageOf(new URL(request.url).searchParams.get("page"), _count.members);
  const [users, activeWarehouses, members, payments] = await Promise.all([
    usersUsed(id),
    prisma.warehouse.count({ where: { organizationId: id, status: "ACTIVE" } }),
    prisma.member.findMany({
      where: { organizationId: id },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip,
      take,
      select: { id: true, role: true, status: true, createdAt: true, user: { select: { name: true, email: true } } },
    }),
    prisma.planPayment.findMany({
      where: { organizationId: id },
      orderBy: { paidAt: "desc" },
      select: { id: true, plan: true, amount: true, currency: true, paidAt: true, user: { select: { name: true } } },
    }),
  ]);

  const details: OrganizationDetails = {
    organization: { ...organization, createdAt: createdAt.toISOString(), trialEndsAt: trialEndsAt?.toISOString() ?? null },
    limits: [
      { label: "Users", used: users, limit: planLimit(USER_LIMITS[organization.plan]) },
      { label: "Active warehouses", used: activeWarehouses, limit: planLimit(WAREHOUSE_LIMITS[organization.plan]) },
    ],
    counts: { products: _count.products, warehouses: _count.warehouses, salesOrders: _count.salesOrders },
    members: members.map(({ user, createdAt: joinedAt, ...member }) => ({ ...member, ...user, joinedAt: joinedAt.toISOString() })),
    totalMembers: _count.members,
    page,
    pages,
    payments: payments.map(({ user, paidAt, ...payment }) => ({ ...payment, paidAt: paidAt.toISOString(), paidBy: user.name })),
  };
  return Response.json(details);
}

/** Suspends or reactivates an organization. Every attempt by a signed-in user is logged. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const body: { status?: unknown; plan?: unknown; trialDays?: unknown } | null = await request.json().catch(() => null);
  if (body && "plan" in body) return changePlan(id, body.plan, body.trialDays);
  const status = body?.status;
  if (status !== "ACTIVE" && status !== "SUSPENDED") return refuse("Choose active or suspended.", 400);

  const admin = await getApiSuperAdmin();
  const user = admin ?? (await getUserSession());
  if (!user) return refuse(SIGNED_OUT, 401);

  const action = status === "SUSPENDED" ? "suspend" : "reactivate";
  const organization = await prisma.organization.findUnique({ where: { id }, select: { name: true } });
  const entry = { organizationId: id, userId: user.id, action, entity: "organization", entityId: id };

  if (!admin) {
    if (organization) await prisma.auditLog.create({ data: { ...entry, summary: `Tried to ${action} organization ${organization.name}`, success: false } });
    return refuse("Only the Super Admin can change an organization’s status.", 403);
  }
  if (!organization) return refuse(NOT_FOUND, 404);

  try {
    const changed = await prisma.$transaction(async (db) => {
      // The condition is part of the update, so two requests at once cannot both change it.
      const { count } = await db.organization.updateMany({ where: { id, status: { not: status } }, data: { status } });
      const summary = count > 0 ? `${status === "SUSPENDED" ? "Suspended" : "Reactivated"} organization ${organization.name}` : `Tried to ${action} organization ${organization.name}, which already was`;
      await db.auditLog.create({ data: { ...entry, summary, success: count > 0 } });
      return count > 0;
    });
    if (changed) return Response.json({ success: true });
    return refuse(`${organization.name} is already ${status === "SUSPENDED" ? "suspended" : "active"}. Refresh the page.`, 409);
  } catch (error) {
    console.error("Could not change organization status", error);
    return refuse("We could not change this organization. Please try again.", 500);
  }
}

/** Moves an organization to another plan, or gives it a free trial of one. Nothing is deleted on the way down: new records are blocked until it fits the limit. */
async function changePlan(id: string, value: unknown, days: unknown) {
  const plan = PLANS.find((item) => item === value);
  const trialDays = TRIAL_DAYS.find((item) => item === days);
  if (!plan || (days !== undefined && (!trialDays || plan === "STARTER"))) return refuse("Choose a plan, and for a trial a paid plan and its length.", 400);

  const admin = await getApiSuperAdmin();
  const user = admin ?? (await getUserSession());
  if (!user) return refuse(SIGNED_OUT, 401);

  await endExpiredTrials(id);
  const organization = await prisma.organization.findUnique({ where: { id }, select: { name: true, plan: true, trialEndsAt: true } });
  const entry = { organizationId: id, userId: user.id, action: trialDays ? "organization.trial" : "organization.plan.change", entity: "organization", entityId: id };
  if (!admin) {
    if (organization) await prisma.auditLog.create({ data: { ...entry, summary: `Tried to change the plan of ${organization.name}`, success: false } });
    return refuse("Only the Super Admin can change an organization’s plan.", 403);
  }
  if (!organization) return refuse(NOT_FOUND, 404);
  if (trialDays && organization.plan !== "STARTER" && !organization.trialEndsAt) return refuse("A trial is only for an organization on Starter.", 409);
  if (!trialDays && organization.plan === plan && !organization.trialEndsAt) return refuse(`${organization.name} is already on ${PLAN_NAMES[plan]}.`, 409);

  const trialEndsAt = trialDays ? new Date(Date.now() + trialDays * 86_400_000) : null;
  const summary = trialDays ? `Gave ${organization.name} a ${trialDays}-day ${PLAN_NAMES[plan]} trial` : `Changed the plan of ${organization.name} from ${PLAN_NAMES[organization.plan]} to ${PLAN_NAMES[plan]}`;
  try {
    await prisma.$transaction([prisma.organization.update({ where: { id }, data: { plan, trialEndsAt } }), prisma.auditLog.create({ data: { ...entry, summary } })]);
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not change organization plan", error);
    return refuse("We could not change the plan. Please try again.", 500);
  }
}
