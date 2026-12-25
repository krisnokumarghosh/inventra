import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function InventoryManagerProductsPage({ searchParams }: PageProps<"/dashboard/inventory-manager/products">) {
  return <ProductsPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
