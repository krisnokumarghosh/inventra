import type { Metadata } from "next";
import OrganizationsPage from "@/components/super-admin/organizations/OrganizationsPage";

export const metadata: Metadata = { title: "Organizations — Inventra" };

export default async function SuperAdminOrganizationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <OrganizationsPage searchParams={await searchParams} />;
}
