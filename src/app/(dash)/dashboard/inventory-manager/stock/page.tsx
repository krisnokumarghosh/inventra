import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function InventoryManagerStockPage({ searchParams }: PageProps<"/dashboard/inventory-manager/stock">) {
  return <StockPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
