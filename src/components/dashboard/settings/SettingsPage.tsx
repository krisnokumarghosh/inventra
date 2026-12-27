import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import LogoField from "@/components/dashboard/settings/LogoField";
import OrganizationId from "@/components/dashboard/settings/OrganizationId";
import SettingsForm from "@/components/dashboard/settings/SettingsForm";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { timeZoneOptions, type DisplaySettings, type SettingsDetails } from "@/lib/settings";

export default async function SettingsPage({ role }: { role: MemberRole }) {
  await requireRole(role);
  const [settings, { logo }] = await Promise.all([serverFetch<SettingsDetails>("/api/settings"), serverFetch<DisplaySettings>("/api/settings/display")]);

  return (
    <>
      <DashboardPageHeader title="Settings" description="Your organization’s details, logo, currency, dates, tax and stock rules." />
      <OrganizationId id={settings.id} />
      <LogoField logo={logo} />
      <SettingsForm initial={settings} timezones={timeZoneOptions()} />
    </>
  );
}
