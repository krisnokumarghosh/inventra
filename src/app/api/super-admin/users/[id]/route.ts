import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { prisma } from "@/lib/prisma";
import type { AccountDetails } from "@/lib/super-admin/account";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = "We could not find this account.";
const RECENT = 20;

const refused = async () => ((await getUserSession()) ? refuse("Only the Super Admin can open accounts.", 403) : refuse(SIGNED_OUT, 401));

/** One account with its sessions, refused sign-ins and latest actions. Session tokens are never selected. */
export async function GET(request: Request, { params }: Context) {
  if (!(await getApiSuperAdmin())) return refused();

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      isSuperAdmin: true,
      disabledAt: true,
      createdAt: true,
      members: { select: { role: true, status: true, organization: { select: { id: true, name: true } } } },
      sessions: { where: { expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: RECENT, select: { id: true, ipAddress: true, userAgent: true, createdAt: true } },
      auditLogs: { orderBy: { createdAt: "desc" }, take: RECENT, select: { id: true, summary: true, success: true, createdAt: true, organization: { select: { name: true } } } },
    },
  });
  if (!user) return refuse(NOT_FOUND, 404);

  const failed = await prisma.failedLogin.findMany({ where: { email: user.email.toLowerCase() }, orderBy: { createdAt: "desc" }, take: RECENT });

  const details: AccountDetails = {
    account: { id, name: user.name, email: user.email, verified: user.emailVerified, superAdmin: user.isSuperAdmin, disabled: user.disabledAt !== null, joinedAt: user.createdAt.toISOString() },
    memberships: user.members.map(({ role, status, organization }) => ({ organizationId: organization.id, organization: organization.name, role, disabled: status === "DISABLED" })),
    sessions: user.sessions.map((row) => ({ id: row.id, ip: row.ipAddress, device: row.userAgent, since: row.createdAt.toISOString() })),
    failedLogins: failed.map((row) => ({ id: row.id, ip: row.ip, at: row.createdAt.toISOString() })),
    activity: user.auditLogs.map((row) => ({ id: row.id, summary: row.summary, success: row.success, organization: row.organization?.name ?? null, at: row.createdAt.toISOString() })),
  };
  return Response.json(details);
}

const ACTIONS = { disable: "Disabled the account of", enable: "Enabled the account of", signOut: "Signed out everywhere" };

/** Disables or enables an account, or ends all its sessions. Super Admin accounts cannot be changed. */
export async function PATCH(request: Request, { params }: Context) {
  const admin = await getApiSuperAdmin();
  if (!admin) return refused();

  const { id } = await params;
  const body: { action?: unknown } | null = await request.json().catch(() => null);
  const action = (["disable", "enable", "signOut"] as const).find((item) => item === body?.action);
  if (!action) return refuse("Choose what to do with the account.", 400);

  const user = await prisma.user.findUnique({ where: { id }, select: { name: true, isSuperAdmin: true, members: { select: { organizationId: true }, take: 1 } } });
  if (!user) return refuse(NOT_FOUND, 404);
  if (user.isSuperAdmin) return refuse("A Super Admin account cannot be changed here.", 403);

  try {
    await prisma.$transaction(async (db) => {
      if (action !== "signOut") await db.user.update({ where: { id }, data: { disabledAt: action === "disable" ? new Date() : null } });
      if (action !== "enable") await db.session.deleteMany({ where: { userId: id } });
      await db.auditLog.create({
        data: { organizationId: user.members[0]?.organizationId ?? null, userId: admin.id, action: `user.${action}`, entity: "user", entityId: id, summary: `${ACTIONS[action]} ${user.name}` },
      });
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not change account", error);
    return refuse("We could not change this account. Please try again.", 500);
  }
}
