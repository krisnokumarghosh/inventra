import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { usersUsed } from "@/lib/core/members";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { USER_LIMITS, canManageMembers, canManageRole, rolesFor, userLimitMessage } from "@/lib/member";
import { prisma } from "@/lib/prisma";
import type { MemberRole } from "@/generated/prisma/enums";

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Changes a member's role or custom role, or turns their access off or on. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/members/[id]">) {
  const { id } = await params;
  const body: { action?: unknown; role?: unknown; customRoleId?: unknown } | null = await request.json().catch(() => null);
  const action = String(body?.action);
  if (action !== "role" && action !== "customRole" && action !== "disable" && action !== "enable") return refuse("Choose what to change.", 400);

  const audit = { action: `member.${action}`, entity: "member" as const, entityId: id };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to change a member" }, "Your role cannot change members.");
  if (member instanceof Response) return member;

  const { organizationId, userId, plan, role: actor } = member;
  const role = String(body?.role) as MemberRole;
  if (action === "role" && !rolesFor(actor).includes(role)) {
    await writeAudit(member, { ...audit, summary: "Tried to give a role that is not allowed", success: false });
    return refuse("You cannot give this role.", 403);
  }

  try {
    await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      // Read again under the lock: the person asking may have just lost their own role.
      const me = await db.member.findUnique({ where: { organizationId_userId: { organizationId, userId } } });
      const target = await db.member.findFirst({ where: { id, organizationId }, include: { user: { select: { name: true } } } });
      if (!target) throw new Rejected("We could not find this member.");
      if (!me || me.status !== "ACTIVE" || target.userId === userId || !canManageRole(me.role, target.role)) throw new Rejected("You cannot change this member.");
      if (action === "role" && !canManageRole(me.role, role)) throw new Rejected("You cannot give this role.");

      let summary: string;
      if (action === "customRole") {
        const custom = await db.customRole.findFirst({ where: { id: String(body?.customRoleId), organizationId } });
        if (!custom) throw new Rejected("We could not find this custom role.");
        if (!canManageRole(me.role, custom.baseRole)) throw new Rejected("You cannot give this role.");
        // The member's role becomes the base role, so every role check keeps working. The custom role only takes away.
        await db.member.update({ where: { id, organizationId }, data: { role: custom.baseRole, customRoleId: custom.id } });
        summary = `Gave ${target.user.name} the custom role ${custom.name} (${ROLE_LABELS[custom.baseRole]})`;
      } else if (action === "role") {
        // A plain role clears any custom one.
        await db.member.update({ where: { id, organizationId }, data: { role, customRoleId: null } });
        summary = `Changed ${target.user.name} from ${ROLE_LABELS[target.role]} to ${ROLE_LABELS[role]}`;
      } else {
        if (action === "enable" && target.status === "DISABLED" && (await usersUsed(organizationId, db)) >= USER_LIMITS[plan]) throw new Rejected(userLimitMessage(plan));
        await db.member.update({ where: { id, organizationId }, data: { status: action === "enable" ? "ACTIVE" : "DISABLED" } });
        summary = `${action === "enable" ? "Enabled" : "Disabled"} ${target.user.name}`;
      }
      await writeAudit(member, { ...audit, summary }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, summary: `Could not change a member: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error("Could not change member", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
