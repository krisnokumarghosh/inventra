import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { serverFetch } from "@/lib/core/server";
import { requireUser, type Membership } from "@/lib/core/session";
import { trialDaysLeft } from "@/lib/billing";
import type { DisplaySettings } from "@/lib/settings";
import { PLAN_LABELS } from "@/lib/organization";

/** Only members of an organization get past this layout. */
export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  const membership = await serverFetch<Membership | null>("/api/organizations");
  if (!membership) redirect("/onboarding");
  if (membership.organization.status === "SUSPENDED") redirect("/suspended");

  const { logo } = await serverFetch<DisplaySettings>("/api/settings/display");
  const { name, brandColor, plan, trialEndsAt } = membership.organization;
  // The expiry reminder: how long the free trial has left, on every page.
  const daysLeft = trialEndsAt && trialDaysLeft(trialEndsAt);
  const planLabel = daysLeft ? `${PLAN_LABELS[plan]} trial · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left ·` : PLAN_LABELS[plan];

  return (
    <DashboardShell organization={{ name, brandColor, logo }} planLabel={planLabel} role={membership.role} customRole={membership.customRole} user={{ name: user.name, email: user.email }}>
      {children}
    </DashboardShell>
  );
}
