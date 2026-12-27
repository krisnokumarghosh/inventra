import type { Metadata } from "next";
import CountsPage from "@/components/dashboard/counts/CountsPage";

export const metadata: Metadata = { title: "Cycle counts — Inventra" };

export default async function InventoryManagerCountsPage({ searchParams }: PageProps<"/dashboard/inventory-manager/counts">) {
  return <CountsPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
