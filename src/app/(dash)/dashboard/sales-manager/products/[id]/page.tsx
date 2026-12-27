import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function SalesManagerProductPage({ params, searchParams }: PageProps<"/dashboard/sales-manager/products/[id]">) {
  return <ProductDetails role="SALES_MANAGER" id={(await params).id} searchParams={await searchParams} />;
}
