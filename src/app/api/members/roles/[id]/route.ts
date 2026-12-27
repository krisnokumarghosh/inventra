import { Prisma } from "@/generated/prisma/client";
import type { MemberRole } from "@/generated/prisma/enums";
import { readCustomRole } from "@/lib/core/custom-roles";
import { refuse, requireEditor, writeAudit, type ApiMember } from "@/lib/core/member";
import { CUSTOM_ROLE_PLAN_MESSAGE, canManageMembers, canManageRole, canUseCustomRoles, customRoleErrors, type CustomRoleInput } from "@/lib/member";
import { prisma } from "@/lib/prisma";

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

const TAKEN = "You already have a role with this name.";

/** Changes a custom role. Its members get the change from their next click. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/members/roles/[id]">) {
  const { id } = await params;
  const audit = { action: "role.update", entity: "role" as const, entityId: id };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to change a custom role" }, "Your role cannot change roles.");
  if (member instanceof Response) return member;

  const input = await readCustomRole(request);
  const errors = customRoleErrors(input, member.role);
  if (!canUseCustomRoles(member.plan)) return save(member, audit, id, null, CUSTOM_ROLE_PLAN_MESSAGE);
  if (errors.baseRole) return save(member, audit, id, null, "You cannot base a role on this one.");
  if (errors.name) return refuse("Check the highlighted fields.", 400, errors);
  return save(member, audit, id, input);
}

/** Deletes a custom role nobody holds. Deleting one in use would quietly give its members more access. */
export async function DELETE(_request: Request, { params }: RouteContext<"/api/members/roles/[id]">) {
  const { id } = await params;
  const audit = { action: "role.delete", entity: "role" as const, entityId: id };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to delete a custom role" }, "Your role cannot delete roles.");
  if (member instanceof Response) return member;

  return save(member, audit, id, "delete");
}

type Audit = { action: string; entity: "role"; entityId: string };

/** Changes or deletes the role. With `problem`, only records and returns the refusal. */
async function save(member: ApiMember, audit: Audit, id: string, change: CustomRoleInput | "delete" | null, problem?: string) {
  const { organizationId, userId } = member;
  if (!change) {
    await writeAudit(member, { ...audit, summary: `Could not change a custom role: ${problem}`, success: false });
    return refuse(problem!, 403);
  }

  try {
    await prisma.$transaction(async (db) => {
      // The same lock as giving a role, so nobody gets this one while it changes.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const me = await db.member.findUnique({ where: { organizationId_userId: { organizationId, userId } } });
      const role = await db.customRole.findFirst({ where: { id, organizationId }, include: { _count: { select: { members: true } } } });
      if (!role) throw new Rejected("We could not find this custom role.");
      if (!me || me.status !== "ACTIVE" || !canManageRole(me.role, role.baseRole)) throw new Rejected("Only the owner can change this role.");

      if (change === "delete") {
        if (role._count.members > 0) throw new Rejected("Give its members another role first.");
        await db.customRole.delete({ where: { id, organizationId } });
        await writeAudit(member, { ...audit, summary: `Deleted custom role ${role.name}` }, db);
        return;
      }

      const baseRole = change.baseRole as MemberRole;
      if (!canManageRole(me.role, baseRole)) throw new Rejected("You cannot base a role on this one.");
      if (await db.customRole.findFirst({ where: { organizationId, id: { not: id }, name: { equals: change.name, mode: "insensitive" } }, select: { id: true } })) throw new Rejected(TAKEN);
      await db.customRole.update({ where: { id, organizationId }, data: { name: change.name, baseRole, hiddenSections: change.hiddenSections, readOnly: change.readOnly } });
      // Members carry the base role themselves, so it has to follow.
      await db.member.updateMany({ where: { organizationId, customRoleId: id }, data: { role: baseRole } });
      await writeAudit(member, { ...audit, summary: `Changed custom role ${change.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    const message = error instanceof Rejected ? error.message : error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? TAKEN : null;
    if (message) {
      await writeAudit(member, { ...audit, summary: `Could not change a custom role: ${message}`, success: false });
      return refuse(message, 409);
    }
    console.error("Could not change custom role", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
