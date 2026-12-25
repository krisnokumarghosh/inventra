import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function WarehouseManagerStockDetailsPage({ params }: PageProps<"/dashboard/warehouse-manager/stock/[id]">) {
  return <StockDetails role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
