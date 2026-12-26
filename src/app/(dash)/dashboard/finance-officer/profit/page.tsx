import type { Metadata } from "next";
import ProfitPage from "@/components/dashboard/profit/ProfitPage";

export const metadata: Metadata = { title: "Costs and profit — Inventra" };

export default async function FinanceOfficerProfitPage({ searchParams }: PageProps<"/dashboard/finance-officer/profit">) {
  return <ProfitPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
