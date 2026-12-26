import type { Metadata } from "next";
import AuditPage from "@/components/dashboard/audit/AuditPage";

export const metadata: Metadata = { title: "Audit history — Inventra" };

export default async function OwnerAuditPage({ searchParams }: PageProps<"/dashboard/owner/audit">) {
  return <AuditPage role="OWNER" searchParams={await searchParams} />;
}
