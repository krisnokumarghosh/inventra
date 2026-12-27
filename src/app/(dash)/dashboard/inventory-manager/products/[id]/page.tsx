import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function InventoryManagerProductPage({ params, searchParams }: PageProps<"/dashboard/inventory-manager/products/[id]">) {
  return <ProductDetails role="INVENTORY_MANAGER" id={(await params).id} searchParams={await searchParams} />;
}
