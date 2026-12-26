import { sendEmail } from "@/lib/core/email";
import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { usersUsed } from "@/lib/core/members";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { USER_LIMITS, canManageMembers, canManageRole, userLimitMessage } from "@/lib/member";
import { prisma } from "@/lib/prisma";

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Approves or rejects a request to join. Approving adds the member and emails them. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/join-requests/[id]">) {
  const { id } = await params;
  const body: { action?: unknown } | null = await request.json().catch(() => null);
  const action = String(body?.action);
  if (action !== "approve" && action !== "reject") return refuse("Choose approve or reject.", 400);

  const audit = { action: `member.join.${action}`, entity: "member" as const, entityId: id };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to decide a request to join" }, "Your role cannot decide requests to join.");
  if (member instanceof Response) return member;

  const { organizationId, userId, plan } = member;
  try {
    const joined = await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      // Read again under the lock: the person asking may have just lost their own role.
      const me = await db.member.findUnique({ where: { organizationId_userId: { organizationId, userId } } });
      const asked = await db.joinRequest.findFirst({
        where: { id, organizationId, rejectedAt: null },
        include: { user: { select: { name: true, email: true } }, organization: { select: { name: true } } },
      });
      if (!asked) throw new Rejected("This request was already decided or withdrawn.");
      if (!me || me.status !== "ACTIVE" || !canManageRole(me.role, asked.role)) throw new Rejected("Only the owner can decide this request.");

      if (action === "reject") {
        await db.joinRequest.update({ where: { id, organizationId }, data: { rejectedAt: new Date() } });
        await writeAudit(member, { ...audit, summary: `Rejected ${asked.user.name}'s request to join` }, db);
        return null;
      }

      if (await db.member.findFirst({ where: { userId: asked.userId, status: "ACTIVE" } })) throw new Rejected("This person already belongs to an organization.");
      if ((await usersUsed(organizationId, db, asked.user.email)) >= USER_LIMITS[plan]) throw new Rejected(userLimitMessage(plan));

      await db.member.upsert({
        where: { organizationId_userId: { organizationId, userId: asked.userId } },
        create: { organizationId, userId: asked.userId, role: asked.role },
        update: { role: asked.role, status: "ACTIVE" },
      });
      await db.joinRequest.delete({ where: { id } });
      // An invitation still open for them has nothing left to do.
      await db.invitation.deleteMany({ where: { organizationId, email: asked.user.email.toLowerCase() } });
      await writeAudit(member, { ...audit, summary: `Approved ${asked.user.name} to join as ${ROLE_LABELS[asked.role]}` }, db);
      return asked;
    });

    if (!joined) return Response.json({ success: true });
    return Response.json({ success: true, emailed: await welcome(joined.user, joined.organization.name, ROLE_LABELS[joined.role]) });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not decide a request to join: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error("Could not decide the request to join", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}

/** A failed email leaves the person added. */
async function welcome(user: { name: string; email: string }, organization: string, role: string) {
  try {
    await sendEmail(
      user.email,
      "Your request to join was approved",
      `Hello ${user.name},\n\nYour request to join ${organization} on Inventra was approved. Your role is ${role}.\n\nOpen your dashboard: ${process.env.NEXT_PUBLIC_BASE_URL}/dashboard\n\nInventra`,
    );
    return true;
  } catch (error) {
    console.error("Could not send the approval email", error);
    return false;
  }
}
