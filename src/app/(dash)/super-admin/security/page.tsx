import type { Metadata } from "next";
import SecurityPage from "@/components/super-admin/security/SecurityPage";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = { title: "Security — Inventra" };

export default async function SuperAdminSecurityPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <SecurityPage searchParams={await searchParams} />;
}
