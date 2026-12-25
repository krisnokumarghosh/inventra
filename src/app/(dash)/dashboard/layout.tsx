import { redirect } from "next/navigation";
import DashboardSideBar from "@/components/dashboard/DashboardSideBar";
import { serverFetch } from "@/lib/core/server";
import { requireUser, type Membership } from "@/lib/core/session";

/** Only members of an organization get past this layout. */
export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  const membership = await serverFetch<Membership | null>("/api/organizations");
  if (!membership) redirect("/onboarding");

  const { name, brandColor } = membership.organization;

  return (
    <div className="flex min-h-svh flex-1 gap-4 p-4 text-base max-lg:flex-col max-lg:gap-1 max-lg:pt-0">
      <a href="#content" className="sr-only z-50 rounded-xl bg-yellow px-4 py-2 text-base font-bold focus:not-sr-only focus:absolute focus:top-6 focus:left-6">
        Skip to content
      </a>
      <DashboardSideBar organization={{ name, brandColor }} role={membership.role} user={{ name: user.name, email: user.email }} />
      <main id="content" className="flex min-w-0 flex-1 flex-col rounded-2xl bg-green-50 p-6 max-md:p-4">
        {children}
      </main>
    </div>
  );
}
