import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function AdminProductsPage({ searchParams }: PageProps<"/dashboard/admin/products">) {
  return <ProductsPage role="ADMIN" searchParams={await searchParams} />;
}
