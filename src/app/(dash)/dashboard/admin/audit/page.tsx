import type { Metadata } from "next";
import AuditPage from "@/components/dashboard/audit/AuditPage";

export const metadata: Metadata = { title: "Audit history — Inventra" };

export default async function AdminAuditPage({ searchParams }: PageProps<"/dashboard/admin/audit">) {
  return <AuditPage role="ADMIN" searchParams={await searchParams} />;
}
