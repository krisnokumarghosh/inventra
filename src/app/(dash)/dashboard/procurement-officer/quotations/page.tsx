import type { Metadata } from "next";
import QuotationsPage from "@/components/dashboard/quotations/QuotationsPage";

export const metadata: Metadata = { title: "Quotations — Inventra" };

export default async function ProcurementOfficerQuotationsPage({ searchParams }: PageProps<"/dashboard/procurement-officer/quotations">) {
  return <QuotationsPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
