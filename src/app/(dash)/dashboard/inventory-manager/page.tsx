import type { Metadata } from "next";
import DashboardHome from "@/components/dashboard/DashboardHome";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = {
  title: "Dashboard — Inventra",
};

export default async function InventoryManagerPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <DashboardHome role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
