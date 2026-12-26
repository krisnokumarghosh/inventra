import type { Metadata } from "next";
import QuotationView from "@/components/dashboard/quotations/QuotationView";

export const metadata: Metadata = { title: "Quotation — Inventra" };

export default async function AdminQuotationPage({ params }: PageProps<"/dashboard/admin/quotations/[id]">) {
  return <QuotationView role="ADMIN" id={(await params).id} />;
}
