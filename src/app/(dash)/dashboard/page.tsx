import { redirect } from "next/navigation";
import { getMembership, requireUser } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";

/** Sends each member to the dashboard of their own role. */
export default async function DashboardPage() {
  const user = await requireUser();
  if (user.isSuperAdmin) redirect("/super-admin");
  const membership = await getMembership(user.id);

  redirect(membership ? dashboardPath(membership.role) : "/onboarding");
}
