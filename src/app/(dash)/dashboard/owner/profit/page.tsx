import type { Metadata } from "next";
import ProfitPage from "@/components/dashboard/profit/ProfitPage";

export const metadata: Metadata = { title: "Costs and profit — Inventra" };

export default async function OwnerProfitPage({ searchParams }: PageProps<"/dashboard/owner/profit">) {
  return <ProfitPage role="OWNER" searchParams={await searchParams} />;
}
