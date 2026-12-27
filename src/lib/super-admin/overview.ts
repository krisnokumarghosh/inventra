import type { OrganizationStatus, Plan } from "@/generated/prisma/enums";

export const NEW_ORGANIZATION_DAYS = 30;
export const LATEST_ORGANIZATIONS = 5;

/** The whole platform at a glance. Times are ISO strings in UTC. */
export type PlatformOverview = {
  organizations: { total: number; active: number; suspended: number; recent: number };
  users: number;
  /** The last six months, oldest first. Revenue is in US cents, the only currency plans are sold in. */
  months: { month: string; organizations: number; users: number; revenue: number }[];
  plans: Record<Plan, number>;
  latest: { id: string; name: string; email: string; plan: Plan; status: OrganizationStatus; createdAt: string }[];
};
