import type { Metadata } from "next";
import ValuationPage from "@/components/dashboard/valuation/ValuationPage";

export const metadata: Metadata = { title: "Stock value — Inventra" };

export default async function FinanceOfficerValuationPage({ searchParams }: PageProps<"/dashboard/finance-officer/valuation">) {
  return <ValuationPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
