import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function ViewerProductPage({ params, searchParams }: PageProps<"/dashboard/viewer/products/[id]">) {
  return <ProductDetails role="VIEWER" id={(await params).id} searchParams={await searchParams} />;
}
