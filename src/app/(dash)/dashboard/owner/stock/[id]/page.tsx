import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function OwnerStockDetailsPage({ params }: PageProps<"/dashboard/owner/stock/[id]">) {
  return <StockDetails role="OWNER" id={(await params).id} />;
}
