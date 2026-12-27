import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function FinanceOfficerProductPage({ params, searchParams }: PageProps<"/dashboard/finance-officer/products/[id]">) {
  return <ProductDetails role="FINANCE_OFFICER" id={(await params).id} searchParams={await searchParams} />;
}
