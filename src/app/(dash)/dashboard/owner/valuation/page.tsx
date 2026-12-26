import type { Metadata } from "next";
import ValuationPage from "@/components/dashboard/valuation/ValuationPage";

export const metadata: Metadata = { title: "Stock value — Inventra" };

export default async function OwnerValuationPage({ searchParams }: PageProps<"/dashboard/owner/valuation">) {
  return <ValuationPage role="OWNER" searchParams={await searchParams} />;
}
