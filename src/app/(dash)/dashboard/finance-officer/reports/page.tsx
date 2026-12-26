import type { Metadata } from "next";
import ReportsPage from "@/components/dashboard/reports/ReportsPage";

export const metadata: Metadata = { title: "Reports — Inventra" };

export default async function FinanceOfficerReportsPage({ searchParams }: PageProps<"/dashboard/finance-officer/reports">) {
  return <ReportsPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
