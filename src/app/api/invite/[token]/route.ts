import { hashToken, usersUsed } from "@/lib/core/members";
import { refuse, SIGNED_OUT } from "@/lib/core/member";
import { getMembership, getUserSession } from "@/lib/core/session";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { USER_LIMITS, isInviteToken, type Invite } from "@/lib/member";
import { prisma } from "@/lib/prisma";

const INVALID = "This invitation link is no longer valid. Ask your admin for a new one.";

const find = (token: string) =>
  isInviteToken(token)
    ? prisma.invitation.findFirst({
        where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() }, organization: { status: "ACTIVE" } },
        include: { organization: { select: { name: true, plan: true } } },
      })
    : null;

/** What the invitation page shows. Holding the link is what allows seeing it; the invited email is not given away. */
export async function GET(_request: Request, { params }: RouteContext<"/api/invite/[token]">) {
  const invitation = await find((await params).token);
  if (!invitation) return Response.json({ state: "invalid" } satisfies Invite);

  const user = await getUserSession();
  const membership = user && (await getMembership(user.id));
  return Response.json({
    state: "open",
    organization: invitation.organization.name,
    role: invitation.role,
    signedInAs: user?.email ?? null,
    match: user?.email.toLowerCase() === invitation.email,
    belongsTo: membership?.organization.name ?? null,
  } satisfies Invite);
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Joins the signed-in user to the organization. Needs the link and the invited email. */
export async function POST(_request: Request, { params }: RouteContext<"/api/invite/[token]">) {
  const user = await getUserSession();
  if (!user) return refuse(SIGNED_OUT, 401);
  if (user.isSuperAdmin) return refuse("A Super Admin account cannot join an organization.", 403);
  const { token } = await params;
  const found = await find(token);
  if (!found) return refuse(INVALID, 404);
  const { organizationId } = found;

  try {
    await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      // Read again: it may have been cancelled or replaced in the meantime.
      const invitation = await db.invitation.findFirst({ where: { id: found.id, organizationId, tokenHash: hashToken(token) } });
      if (!invitation) throw new Rejected(INVALID);
      if (user.email.toLowerCase() !== invitation.email) throw new Rejected("This invitation is for another email address.");
      if (await db.member.findFirst({ where: { userId: user.id, status: "ACTIVE" } })) throw new Rejected("Your account already belongs to an organization.");
      // The invitation itself holds one place, so it is left out of the count.
      if ((await usersUsed(organizationId, db, invitation.email)) >= USER_LIMITS[found.organization.plan]) throw new Rejected("This organization has no room for more users. Tell your admin.");

      await db.member.upsert({
        where: { organizationId_userId: { organizationId, userId: user.id } },
        create: { organizationId, userId: user.id, role: invitation.role },
        update: { role: invitation.role, status: "ACTIVE" },
      });
      await db.invitation.delete({ where: { id: invitation.id } });
      await db.joinRequest.deleteMany({ where: { userId: user.id } });
      await db.auditLog.create({
        data: { organizationId, userId: user.id, action: "member.join", entity: "member", entityId: invitation.id, summary: `${user.name} joined as ${ROLE_LABELS[invitation.role]}` },
      });
    });
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Rejected) return refuse(error.message, 409);
    console.error("Could not accept invitation", error);
    return refuse("We could not add you. Please try again.", 500);
  }
}
