import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function AdminStockDetailsPage({ params }: PageProps<"/dashboard/admin/stock/[id]">) {
  return <StockDetails role="ADMIN" id={(await params).id} />;
}
