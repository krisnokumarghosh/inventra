import type { Metadata } from "next";
import InsightsPage from "@/components/dashboard/insights/InsightsPage";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = { title: "Insights — Inventra" };

export default async function AdminInsightsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <InsightsPage role="ADMIN" searchParams={await searchParams} />;
}
