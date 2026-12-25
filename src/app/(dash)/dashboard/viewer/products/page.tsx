import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function ViewerProductsPage({ searchParams }: PageProps<"/dashboard/viewer/products">) {
  return <ProductsPage role="VIEWER" searchParams={await searchParams} />;
}
