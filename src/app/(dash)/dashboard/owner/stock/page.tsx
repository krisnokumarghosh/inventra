import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function OwnerStockPage({ searchParams }: PageProps<"/dashboard/owner/stock">) {
  return <StockPage role="OWNER" searchParams={await searchParams} />;
}
