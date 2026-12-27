import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function OwnerProductPage({ params, searchParams }: PageProps<"/dashboard/owner/products/[id]">) {
  return <ProductDetails role="OWNER" id={(await params).id} searchParams={await searchParams} />;
}
