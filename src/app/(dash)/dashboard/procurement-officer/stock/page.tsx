import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function ProcurementOfficerStockPage({ searchParams }: PageProps<"/dashboard/procurement-officer/stock">) {
  return <StockPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
