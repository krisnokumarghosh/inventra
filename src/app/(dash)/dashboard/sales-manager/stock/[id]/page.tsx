import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function SalesManagerStockDetailsPage({ params }: PageProps<"/dashboard/sales-manager/stock/[id]">) {
  return <StockDetails role="SALES_MANAGER" id={(await params).id} />;
}
