import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import OrganizationId from "@/components/dashboard/settings/OrganizationId";
import SettingsForm from "@/components/dashboard/settings/SettingsForm";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { timeZoneOptions, type SettingsDetails } from "@/lib/settings";

export default async function SettingsPage({ role }: { role: MemberRole }) {
  await requireRole(role);
  const settings = await serverFetch<SettingsDetails>("/api/settings");

  return (
    <>
      <DashboardPageHeader title="Settings" description="Your organization’s name, business email, business type, brand color, currency and time zone." />
      <OrganizationId id={settings.id} />
      <SettingsForm initial={settings} timezones={timeZoneOptions()} />
    </>
  );
}
