import type { Metadata } from "next";
import QuotationView from "@/components/dashboard/quotations/QuotationView";

export const metadata: Metadata = { title: "Quotation — Inventra" };

export default async function ViewerQuotationPage({ params }: PageProps<"/dashboard/viewer/quotations/[id]">) {
  return <QuotationView role="VIEWER" id={(await params).id} />;
}
