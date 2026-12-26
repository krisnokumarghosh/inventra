import type { Metadata } from "next";
import QuotationsPage from "@/components/dashboard/quotations/QuotationsPage";

export const metadata: Metadata = { title: "Quotations — Inventra" };

export default async function ViewerQuotationsPage({ searchParams }: PageProps<"/dashboard/viewer/quotations">) {
  return <QuotationsPage role="VIEWER" searchParams={await searchParams} />;
}
