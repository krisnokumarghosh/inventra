import type { Metadata } from "next";
import QuotationsPage from "@/components/dashboard/quotations/QuotationsPage";

export const metadata: Metadata = { title: "Quotations — Inventra" };

export default async function OwnerQuotationsPage({ searchParams }: PageProps<"/dashboard/owner/quotations">) {
  return <QuotationsPage role="OWNER" searchParams={await searchParams} />;
}
