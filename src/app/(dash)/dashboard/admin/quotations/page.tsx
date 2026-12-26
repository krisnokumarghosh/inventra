import type { Metadata } from "next";
import QuotationsPage from "@/components/dashboard/quotations/QuotationsPage";

export const metadata: Metadata = { title: "Quotations — Inventra" };

export default async function AdminQuotationsPage({ searchParams }: PageProps<"/dashboard/admin/quotations">) {
  return <QuotationsPage role="ADMIN" searchParams={await searchParams} />;
}
