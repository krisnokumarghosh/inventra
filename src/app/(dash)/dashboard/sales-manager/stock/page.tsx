import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function SalesManagerStockPage({ searchParams }: PageProps<"/dashboard/sales-manager/stock">) {
  return <StockPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
