import type { Metadata } from "next";
import ProductsPage from "@/components/dashboard/products/ProductsPage";

export const metadata: Metadata = { title: "Products — Inventra" };

export default async function FinanceOfficerProductsPage({ searchParams }: PageProps<"/dashboard/finance-officer/products">) {
  return <ProductsPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
