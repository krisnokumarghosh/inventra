import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function WarehouseManagerProductsPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/products">) {
  return <ProductsPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
