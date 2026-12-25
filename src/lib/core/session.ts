import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { MemberRole } from "@/generated/prisma/enums";
import { auth } from "../auth";
import { prisma } from "../prisma";

export const getUserSession = async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
};

/** For pages that need a signed-in user. */
export const requireUser = async () => {
  const user = await getUserSession();
  if (!user) redirect("/login");

  return user;
};

/** The user's organization and their role in it, or null when they have not joined one. */
export const getMembership = async (userId: string) =>
  prisma.member.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      organization: {
        select: { id: true, name: true, brandColor: true, currency: true, timezone: true, plan: true, status: true },
      },
    },
  });

export type Membership = NonNullable<Awaited<ReturnType<typeof getMembership>>>;

/** For pages only some roles may open. Roles belong to the membership, not to the user. */
export const requireRole = async (...roles: MemberRole[]) => {
  const user = await requireUser();
  const membership = await getMembership(user.id);
  if (!membership) redirect("/onboarding");
  if (!roles.includes(membership.role)) redirect("/unauthorized");

  return membership;
};
