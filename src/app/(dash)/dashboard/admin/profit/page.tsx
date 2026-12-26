import type { Metadata } from "next";
import ProfitPage from "@/components/dashboard/profit/ProfitPage";

export const metadata: Metadata = { title: "Costs and profit — Inventra" };

export default async function AdminProfitPage({ searchParams }: PageProps<"/dashboard/admin/profit">) {
  return <ProfitPage role="ADMIN" searchParams={await searchParams} />;
}
