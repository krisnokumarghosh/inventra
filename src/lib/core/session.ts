import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { MemberRole } from "@/generated/prisma/enums";
import { auth } from "../auth";
import { PATH_HEADER, hidesPage } from "../custom-role";
import { prisma } from "../prisma";
import { endExpiredTrials } from "./trial";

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
export const getMembership = async (userId: string) => {
  const membership = await prisma.member.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      // What this member's custom role takes away from that role.
      customRole: { select: { name: true, hiddenSections: true, readOnly: true } },
      organization: {
        select: { id: true, name: true, brandColor: true, currency: true, timezone: true, plan: true, status: true, trialEndsAt: true },
      },
    },
  });
  const organization = membership?.organization;
  if (!organization?.trialEndsAt || organization.trialEndsAt > new Date()) return membership;

  await endExpiredTrials(organization.id);
  return { ...membership!, organization: { ...organization, plan: "STARTER" as const, trialEndsAt: null } };
};

export type Membership = NonNullable<Awaited<ReturnType<typeof getMembership>>>;

/** For pages only some roles may open. Roles belong to the membership, not to the user. */
export const requireRole = async (...roles: MemberRole[]) => {
  const user = await requireUser();
  const membership = await getMembership(user.id);
  if (!membership) redirect("/onboarding");
  if (!roles.includes(membership.role)) redirect("/unauthorized");
  const { customRole } = membership;
  if (customRole && hidesPage(customRole, (await headers()).get(PATH_HEADER))) redirect("/unauthorized");

  return membership;
};
