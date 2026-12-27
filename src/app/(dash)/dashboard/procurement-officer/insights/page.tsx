import type { Metadata } from "next";
import InsightsPage from "@/components/dashboard/insights/InsightsPage";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = { title: "Insights — Inventra" };

export default async function ProcurementOfficerInsightsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <InsightsPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
