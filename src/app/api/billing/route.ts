import { billingView } from "@/lib/billing";
import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { usersUsed } from "@/lib/core/members";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";

/** The organization's plan and its usage against the plan's limits. Read only. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("billing")?.roles.includes(member.role)) return refuse("Your role cannot open billing.", 403);

  const { organizationId, plan } = member;
  const [users, warehouses] = await Promise.all([
    usersUsed(organizationId),
    prisma.warehouse.count({ where: { organizationId, status: "ACTIVE" } }),
  ]);

  return Response.json({ ...billingView(plan, users, warehouses), onTrial: member.onTrial });
}
