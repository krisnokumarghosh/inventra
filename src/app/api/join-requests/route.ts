import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getMembership, getUserSession } from "@/lib/core/session";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { joinErrors, type MyJoinRequest } from "@/lib/member";
import { prisma } from "@/lib/prisma";
import type { MemberRole } from "@/generated/prisma/enums";

/** The signed-in user's own request, or null. */
export async function GET() {
  const user = await getUserSession();
  if (!user) return refuse(SIGNED_OUT, 401);

  const request = await prisma.joinRequest.findUnique({ where: { userId: user.id }, include: { organization: { select: { name: true } } } });
  return Response.json((request && { organization: request.organization.name, role: request.role, rejected: Boolean(request.rejectedAt) }) satisfies MyJoinRequest);
}

/** Asks to join an organization. Asking again replaces the earlier request. */
export async function POST(request: Request) {
  const user = await getUserSession();
  if (!user) return refuse(SIGNED_OUT, 401);
  if (!user.emailVerified) return refuse("Verify your email first.", 403);
  if (user.isSuperAdmin) return refuse("A Super Admin account cannot join an organization.", 403);
  if (await getMembership(user.id)) return refuse("Your account already belongs to an organization.", 409);

  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const organizationId = typeof body?.organizationId === "string" ? body.organizationId.trim() : "";
  const role = String(body?.role) as MemberRole;
  const errors = joinErrors({ organizationId, role });
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  const organization = await prisma.organization.findFirst({ where: { id: organizationId, status: "ACTIVE" }, select: { id: true } });
  if (!organization) return refuse("Check the highlighted fields.", 404, { organizationId: "No organization has this ID." });
  if (await prisma.member.findUnique({ where: { organizationId_userId: { organizationId, userId: user.id } } })) {
    return refuse("Your access to this organization was turned off. Ask its admin to enable you.", 409);
  }

  const data = { organizationId, role, rejectedAt: null, createdAt: new Date() };
  await prisma.$transaction([
    prisma.joinRequest.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data }),
    prisma.auditLog.create({ data: { organizationId, userId: user.id, action: "member.join.request", entity: "member", summary: `${user.name} asked to join as ${ROLE_LABELS[role]}` } }),
  ]);
  return Response.json({ success: true }, { status: 201 });
}

/** Withdraws the signed-in user's own request. */
export async function DELETE() {
  const user = await getUserSession();
  if (!user) return refuse(SIGNED_OUT, 401);

  await prisma.joinRequest.deleteMany({ where: { userId: user.id } });
  return Response.json({ success: true });
}
