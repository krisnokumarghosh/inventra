import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function FinanceOfficerStockPage({ searchParams }: PageProps<"/dashboard/finance-officer/stock">) {
  return <StockPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
