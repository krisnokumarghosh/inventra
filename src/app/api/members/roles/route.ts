import { Prisma } from "@/generated/prisma/client";
import type { MemberRole } from "@/generated/prisma/enums";
import { readCustomRole } from "@/lib/core/custom-roles";
import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { CUSTOM_ROLE_PLAN_MESSAGE, canManageMembers, canUseCustomRoles, customRoleErrors } from "@/lib/member";
import { prisma } from "@/lib/prisma";

const TAKEN = "You already have a role with this name.";

/** Makes a custom role. */
export async function POST(request: Request) {
  const audit = { action: "role.create", entity: "role" as const };
  const member = await requireEditor(canManageMembers, { ...audit, summary: "Tried to add a custom role" }, "Your role cannot add roles.");
  if (member instanceof Response) return member;

  const { organizationId, plan, role: actor } = member;
  const input = await readCustomRole(request);
  const errors = customRoleErrors(input, actor);
  const problem = !canUseCustomRoles(plan) ? CUSTOM_ROLE_PLAN_MESSAGE : errors.baseRole && "You cannot base a role on this one.";
  if (problem) {
    await writeAudit(member, { ...audit, summary: `Could not add a custom role: ${problem}`, success: false });
    return refuse(problem, 403, errors);
  }
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  const { name } = input;
  const baseRole = input.baseRole as MemberRole;
  if (await prisma.customRole.findFirst({ where: { organizationId, name: { equals: name, mode: "insensitive" } }, select: { id: true } })) {
    return refuse(TAKEN, 409, { name: TAKEN });
  }

  try {
    await prisma.$transaction(async (db) => {
      const { id } = await db.customRole.create({ data: { organizationId, name, baseRole, hiddenSections: input.hiddenSections, readOnly: input.readOnly }, select: { id: true } });
      await writeAudit(member, { ...audit, entityId: id, summary: `Added custom role ${name}, based on ${ROLE_LABELS[baseRole]}` }, db);
    });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return refuse(TAKEN, 409, { name: TAKEN });
    console.error("Could not add custom role", error);
    return refuse("We could not add this role. Please try again.", 500);
  }
}
