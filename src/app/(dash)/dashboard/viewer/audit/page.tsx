import type { Metadata } from "next";
import AuditPage from "@/components/dashboard/audit/AuditPage";

export const metadata: Metadata = { title: "Audit history — Inventra" };

export default async function ViewerAuditPage({ searchParams }: PageProps<"/dashboard/viewer/audit">) {
  return <AuditPage role="VIEWER" searchParams={await searchParams} />;
}
