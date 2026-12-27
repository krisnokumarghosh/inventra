import type { Metadata } from "next";
import AccountPage from "@/components/super-admin/users/AccountPage";

export const metadata: Metadata = { title: "Account — Inventra" };

export default async function SuperAdminAccountPage({ params }: { params: Promise<{ id: string }> }) {
  return <AccountPage id={(await params).id} />;
}
