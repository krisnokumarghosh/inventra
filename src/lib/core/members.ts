import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/list";
import { USER_LIMITS, canManageRole, canUseCustomRoles, type MemberList } from "@/lib/member";
import { prisma } from "@/lib/prisma";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** A new secret for an invitation link, and what to store of it. */
export const newToken = () => {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
};

/** Active members plus invitations still open, leaving out one email that is about to be invited again. */
export async function usersUsed(organizationId: string, db: Prisma.TransactionClient = prisma, except?: string) {
  const [members, invitations] = await Promise.all([
    db.member.count({ where: { organizationId, status: "ACTIVE" } }),
    db.invitation.count({ where: { organizationId, expiresAt: { gt: new Date() }, email: except ? { not: except } : undefined } }),
  ]);
  return members + invitations;
}

export async function listMembers({ organizationId, userId, role: actor, plan }: ApiMember, params: URLSearchParams): Promise<MemberList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const role = params.get("role") ?? "";
  const status = params.get("status") ?? "";
  const contains = { contains: search, mode: "insensitive" as const };
  const where: Prisma.MemberWhereInput = {
    organizationId,
    ...(Object.hasOwn(ROLE_LABELS, role) && { role: role as keyof typeof ROLE_LABELS }),
    ...((status === "ACTIVE" || status === "DISABLED") && { status }),
    ...(search && { user: { OR: [{ name: contains }, { email: contains }] } }),
  };

  const total = await prisma.member.count({ where });
  const { page, pages, skip, take } = pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.MemberOrderByWithRelationInput =
    sort === "name" ? { user: { name: direction } } : sort === "role" ? { role: direction } : { createdAt: sort === "joined" ? direction : "asc" };

  const [members, invitations, used, requests, customRoles] = await Promise.all([
    prisma.member.findMany({ where, orderBy: [orderBy, { id: "asc" }], skip, take, include: { user: { select: { name: true, email: true } }, customRole: { select: { id: true, name: true } } } }),
    prisma.invitation.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    usersUsed(organizationId),
    prisma.joinRequest.findMany({ where: { organizationId, rejectedAt: null }, orderBy: { createdAt: "asc" }, include: { user: { select: { name: true, email: true } } } }),
    prisma.customRole.findMany({ where: { organizationId }, orderBy: { name: "asc" }, include: { _count: { select: { members: true } } } }),
  ]);

  return {
    members: members.map((member) => ({
      id: member.id,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
      customRole: member.customRole,
      status: member.status,
      joinedAt: member.createdAt.toISOString(),
      isYou: member.userId === userId,
      canManage: member.userId !== userId && canManageRole(actor, member.role),
    })),
    invitations: invitations.map(({ id, email, role, expiresAt }) => ({
      id,
      email,
      role,
      expiresAt: expiresAt.toISOString(),
      expired: expiresAt <= new Date(),
      canManage: canManageRole(actor, role),
    })),
    requests: requests.map(({ id, role, createdAt, user }) => ({ id, name: user.name, email: user.email, role, askedAt: createdAt.toISOString(), canManage: canManageRole(actor, role) })),
    customRoles: customRoles.map(({ id, name, baseRole, hiddenSections, readOnly, _count }) => ({
      id,
      name,
      baseRole,
      hiddenSections,
      readOnly,
      members: _count.members,
      canManage: canManageRole(actor, baseRole),
    })),
    canUseCustomRoles: canUseCustomRoles(plan),
    used,
    limit: Number.isFinite(USER_LIMITS[plan]) ? USER_LIMITS[plan] : null,
    total,
    page,
    pages,
  };
}
