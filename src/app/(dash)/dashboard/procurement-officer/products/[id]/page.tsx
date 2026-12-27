import type { Metadata } from "next";
import ProductDetails from "@/components/dashboard/products/ProductDetails";

export const metadata: Metadata = { title: "Product details — Inventra" };

export default async function ProcurementOfficerProductPage({ params, searchParams }: PageProps<"/dashboard/procurement-officer/products/[id]">) {
  return <ProductDetails role="PROCUREMENT_OFFICER" id={(await params).id} searchParams={await searchParams} />;
}
