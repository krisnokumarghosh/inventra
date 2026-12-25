import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function OwnerProductsPage({ searchParams }: PageProps<"/dashboard/owner/products">) {
  return <ProductsPage role="OWNER" searchParams={await searchParams} />;
}
