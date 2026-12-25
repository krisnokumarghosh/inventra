import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function WarehouseManagerStockPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/stock">) {
  return <StockPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
