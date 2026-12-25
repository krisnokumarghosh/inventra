import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function ViewerStockPage({ searchParams }: PageProps<"/dashboard/viewer/stock">) {
  return <StockPage role="VIEWER" searchParams={await searchParams} />;
}
