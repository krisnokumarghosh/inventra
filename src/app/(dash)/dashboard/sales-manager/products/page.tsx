import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function SalesManagerProductsPage({ searchParams }: PageProps<"/dashboard/sales-manager/products">) {
  return <ProductsPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
