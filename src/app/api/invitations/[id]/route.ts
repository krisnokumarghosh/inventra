import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { newToken, usersUsed } from "@/lib/core/members";
import { INVITE_DAYS, USER_LIMITS, canManageMembers, canManageRole, userLimitMessage } from "@/lib/member";
import { prisma } from "@/lib/prisma";

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Cancels an invitation, or gives it a new link and another week. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/invitations/[id]">) {
  const { id } = await params;
  const body: { action?: unknown } | null = await request.json().catch(() => null);
  const action = String(body?.action);
  if (action !== "renew" && action !== "cancel") return refuse("Choose what to do with this invitation.", 400);

  const audit = { action: `member.invite.${action}`, entity: "member" as const, entityId: id };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to change an invitation" }, "Your role cannot change invitations.");
  if (member instanceof Response) return member;

  const { organizationId, plan, role: actor } = member;
  const { token, tokenHash } = newToken();
  try {
    await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const invitation = await db.invitation.findFirst({ where: { id, organizationId } });
      if (!invitation) throw new Rejected("This invitation was already accepted or cancelled.");
      if (!canManageRole(actor, invitation.role)) throw new Rejected("Only the owner can change this invitation.");

      if (action === "cancel") await db.invitation.delete({ where: { id, organizationId } });
      else {
        if ((await usersUsed(organizationId, db, invitation.email)) >= USER_LIMITS[plan]) throw new Rejected(userLimitMessage(plan));
        await db.invitation.update({ where: { id, organizationId }, data: { tokenHash, expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) } });
      }
      await writeAudit(member, { ...audit, summary: `${action === "cancel" ? "Cancelled the invitation for" : "Made a new invitation link for"} ${invitation.email}` }, db);
    });
    return Response.json({ success: true, token: action === "renew" ? token : undefined });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not change an invitation: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error("Could not change invitation", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
