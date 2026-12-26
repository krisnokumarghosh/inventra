import type { Metadata } from "next";
import ReorderPage from "@/components/dashboard/reorder/ReorderPage";

export const metadata: Metadata = { title: "Reorder — Inventra" };

export default async function InventoryManagerReorderPage({ searchParams }: PageProps<"/dashboard/inventory-manager/reorder">) {
  return <ReorderPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
