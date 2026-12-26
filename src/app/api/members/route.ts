import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { listMembers, newToken, usersUsed } from "@/lib/core/members";
import { ROLE_LABELS, findMenuItem } from "@/lib/dashboard-menu";
import { INVITE_DAYS, USER_LIMITS, canManageMembers, canManageRole, inviteErrors, userLimitMessage } from "@/lib/member";
import { prisma } from "@/lib/prisma";
import type { MemberRole } from "@/generated/prisma/enums";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("members")?.roles.includes(member.role)) return refuse("Your role cannot open members.", 403);

  return Response.json(await listMembers(member, new URL(request.url).searchParams));
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Invites someone. Inviting the same email again replaces the old link. */
export async function POST(request: Request) {
  const audit = { action: "member.invite", entity: "member" as const };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to invite a member" }, "Your role cannot invite people.");
  if (member instanceof Response) return member;

  const { organizationId, userId, plan, role: actor } = member;
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = String(body?.role) as MemberRole;
  const errors = inviteErrors(email, role, actor);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  const { token, tokenHash } = newToken();
  try {
    await prisma.$transaction(async (db) => {
      // So two invitations cannot both take the last place in the plan.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      if (await db.member.findFirst({ where: { organizationId, user: { email: { equals: email, mode: "insensitive" } } } })) {
        throw new Rejected("This person is already a member. Change or enable them in the list.");
      }
      const open = await db.invitation.findUnique({ where: { organizationId_email: { organizationId, email } } });
      if (open && !canManageRole(actor, open.role)) throw new Rejected("Only the owner can change this invitation.");
      if ((await usersUsed(organizationId, db, email)) >= USER_LIMITS[plan]) throw new Rejected(userLimitMessage(plan));

      const data = { role, tokenHash, invitedById: userId, createdAt: new Date(), expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) };
      const invitation = await db.invitation.upsert({ where: { organizationId_email: { organizationId, email } }, create: { organizationId, email, ...data }, update: data });
      await writeAudit(member, { ...audit, entityId: invitation.id, summary: `Invited ${email} as ${ROLE_LABELS[role]}` }, db);
    });
    return Response.json({ success: true, token }, { status: 201 });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not invite ${email}: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error("Could not invite", error);
    return refuse("We could not send this invitation. Please try again.", 500);
  }
}
