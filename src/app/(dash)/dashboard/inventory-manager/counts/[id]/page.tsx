import type { Metadata } from "next";
import CountView from "@/components/dashboard/counts/CountView";

export const metadata: Metadata = { title: "Cycle count — Inventra" };

export default async function InventoryManagerCountPage({ params }: PageProps<"/dashboard/inventory-manager/counts/[id]">) {
  return <CountView role="INVENTORY_MANAGER" id={(await params).id} />;
}
