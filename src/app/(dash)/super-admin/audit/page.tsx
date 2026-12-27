import type { Metadata } from "next";
import PlatformAuditPage from "@/components/super-admin/audit/PlatformAuditPage";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = { title: "Audit history — Inventra" };

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireSuperAdmin();

  return <PlatformAuditPage searchParams={await searchParams} />;
}
