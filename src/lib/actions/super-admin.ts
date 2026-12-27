"use server";

import type { OrganizationStatus, Plan } from "@/generated/prisma/enums";
import { send } from "@/lib/core/send";
import type { OrganizationStatusResult } from "@/lib/super-admin/organizations";

/** Suspends or reactivates an organization. The API checks that the caller is the Super Admin. */
export async function setOrganizationStatus(id: string, status: OrganizationStatus): Promise<OrganizationStatusResult> {
  return send<OrganizationStatusResult>(`/api/super-admin/organizations/${encodeURIComponent(id)}`, { status }, "PATCH");
}

export async function setOrganizationPlan(id: string, plan: Plan, trialDays?: number): Promise<OrganizationStatusResult> {
  return send<OrganizationStatusResult>(`/api/super-admin/organizations/${encodeURIComponent(id)}`, { plan, trialDays }, "PATCH");
}

export type AccountAction = "disable" | "enable" | "signOut";

export async function changeAccount(id: string, action: AccountAction): Promise<OrganizationStatusResult> {
  return send<OrganizationStatusResult>(`/api/super-admin/users/${encodeURIComponent(id)}`, { action }, "PATCH");
}
