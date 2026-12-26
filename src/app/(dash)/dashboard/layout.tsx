import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { serverFetch } from "@/lib/core/server";
import { requireUser, type Membership } from "@/lib/core/session";
import { PLAN_LABELS } from "@/lib/organization";

/** Only members of an organization get past this layout. */
export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  const membership = await serverFetch<Membership | null>("/api/organizations");
  if (!membership) redirect("/onboarding");

  const { name, brandColor, plan } = membership.organization;

  return (
    <DashboardShell organization={{ name, brandColor }} planLabel={PLAN_LABELS[plan]} role={membership.role} user={{ name: user.name, email: user.email }}>
      {children}
    </DashboardShell>
  );
}
