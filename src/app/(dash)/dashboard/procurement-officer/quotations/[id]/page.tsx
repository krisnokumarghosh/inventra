import type { Metadata } from "next";
import QuotationView from "@/components/dashboard/quotations/QuotationView";

export const metadata: Metadata = { title: "Quotation — Inventra" };

export default async function ProcurementOfficerQuotationPage({ params }: PageProps<"/dashboard/procurement-officer/quotations/[id]">) {
  return <QuotationView role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
