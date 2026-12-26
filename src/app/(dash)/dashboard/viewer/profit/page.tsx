import type { Metadata } from "next";
import ProfitPage from "@/components/dashboard/profit/ProfitPage";

export const metadata: Metadata = { title: "Costs and profit — Inventra" };

export default async function ViewerProfitPage({ searchParams }: PageProps<"/dashboard/viewer/profit">) {
  return <ProfitPage role="VIEWER" searchParams={await searchParams} />;
}
