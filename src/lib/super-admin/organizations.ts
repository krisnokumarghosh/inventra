import type { BusinessType, MemberRole, MemberStatus, OrganizationStatus, Plan } from "@/generated/prisma/enums";

export const ORGANIZATION_FILTER = ["q", "status", "plan", "sort", "dir", "page"] as const;

export const ORGANIZATION_STATUS_LABELS: Record<OrganizationStatus, string> = { ACTIVE: "Active", SUSPENDED: "Suspended" };

export type OrganizationList = {
  organizations: { id: string; name: string; email: string; plan: Plan; status: OrganizationStatus; members: number; createdAt: string }[];
  total: number;
  page: number;
  pages: number;
};

/** One organization for the Super Admin: its settings and members, and only counts of its business data. */
export type OrganizationDetails = {
  organization: {
    id: string;
    name: string;
    email: string;
    businessType: BusinessType;
    currency: string;
    timezone: string;
    brandColor: string;
    plan: Plan;
    status: OrganizationStatus;
    createdAt: string;
    trialEndsAt: string | null;
  };
  /** What counts against the plan. A null limit means unlimited. */
  limits: { label: string; used: number; limit: number | null }[];
  counts: { products: number; warehouses: number; salesOrders: number };
  members: { id: string; name: string; email: string; role: MemberRole; status: MemberStatus; joinedAt: string }[];
  totalMembers: number;
  page: number;
  pages: number;
  /** Amounts are in cents. */
  payments: { id: string; plan: Plan; amount: number; currency: string; paidAt: string; paidBy: string }[];
};

export type OrganizationStatusResult = { success: true } | { success: false; message: string };

export const TRIAL_DAYS = [7, 14, 30];
