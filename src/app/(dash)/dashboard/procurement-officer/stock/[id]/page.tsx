import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function ProcurementOfficerStockDetailsPage({ params }: PageProps<"/dashboard/procurement-officer/stock/[id]">) {
  return <StockDetails role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
