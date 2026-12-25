import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function ProcurementOfficerProductsPage({ searchParams }: PageProps<"/dashboard/procurement-officer/products">) {
  return <ProductsPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
