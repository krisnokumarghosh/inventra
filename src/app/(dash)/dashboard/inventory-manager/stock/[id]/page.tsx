import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function InventoryManagerStockDetailsPage({ params }: PageProps<"/dashboard/inventory-manager/stock/[id]">) {
  return <StockDetails role="INVENTORY_MANAGER" id={(await params).id} />;
}
