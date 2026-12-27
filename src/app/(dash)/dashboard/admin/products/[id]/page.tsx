import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function AdminProductPage({ params, searchParams }: PageProps<"/dashboard/admin/products/[id]">) {
  return <ProductDetails role="ADMIN" id={(await params).id} searchParams={await searchParams} />;
}
