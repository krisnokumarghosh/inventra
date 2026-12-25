import type { Metadata } from "next";
import AdjustmentsPage from "@/components/dashboard/adjustments/AdjustmentsPage";

export const metadata: Metadata = { title: "Adjustments — Inventra" };

export default async function InventoryManagerAdjustmentsPage({ searchParams }: PageProps<"/dashboard/inventory-manager/adjustments">) {
  return <AdjustmentsPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
