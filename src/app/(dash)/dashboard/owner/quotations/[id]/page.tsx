import type { Metadata } from "next";
import QuotationView from "@/components/dashboard/quotations/QuotationView";

export const metadata: Metadata = { title: "Quotation — Inventra" };

export default async function OwnerQuotationPage({ params }: PageProps<"/dashboard/owner/quotations/[id]">) {
  return <QuotationView role="OWNER" id={(await params).id} />;
}
