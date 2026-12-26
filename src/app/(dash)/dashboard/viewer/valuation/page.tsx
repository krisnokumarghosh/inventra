import type { Metadata } from "next";
import ValuationPage from "@/components/dashboard/valuation/ValuationPage";

export const metadata: Metadata = { title: "Stock value — Inventra" };

export default async function ViewerValuationPage({ searchParams }: PageProps<"/dashboard/viewer/valuation">) {
  return <ValuationPage role="VIEWER" searchParams={await searchParams} />;
}
