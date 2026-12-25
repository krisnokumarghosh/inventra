import type { Metadata } from "next";
import StockDetails from "@/components/dashboard/stock/StockDetails";

export const metadata: Metadata = { title: "Stock details — Inventra" };

export default async function FinanceOfficerStockDetailsPage({ params }: PageProps<"/dashboard/finance-officer/stock/[id]">) {
  return <StockDetails role="FINANCE_OFFICER" id={(await params).id} />;
}
