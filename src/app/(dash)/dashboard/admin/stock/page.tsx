import type { Metadata } from "next";
import StockPage from "@/components/dashboard/stock/StockPage";

export const metadata: Metadata = { title: "Stock — Inventra" };

export default async function AdminStockPage({ searchParams }: PageProps<"/dashboard/admin/stock">) {
  return <StockPage role="ADMIN" searchParams={await searchParams} />;
}
