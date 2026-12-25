import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function ViewerStockDetailsPage({ params }: PageProps<"/dashboard/viewer/stock/[id]">) {
  return <StockDetails role="VIEWER" id={(await params).id} />;
}
