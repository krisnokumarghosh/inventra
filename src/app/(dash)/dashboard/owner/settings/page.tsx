import type { Metadata } from "next";
import SettingsPage from "@/components/dashboard/settings/SettingsPage";

export const metadata: Metadata = { title: "Settings — Inventra" };

export default async function OwnerSettingsPage() {
  return <SettingsPage role="OWNER" />;
}
