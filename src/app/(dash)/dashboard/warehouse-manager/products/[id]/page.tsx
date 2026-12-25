import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function WarehouseManagerProductPage({ params }: PageProps<"/dashboard/warehouse-manager/products/[id]">) {
  return <ProductDetails role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
