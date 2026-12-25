import type { Metadata } from "next";
import SuppliersPage from "@/components/dashboard/suppliers/SuppliersPage";

export const metadata: Metadata = { title: "Suppliers — Inventra" };

export default async function ViewerSuppliersPage({ searchParams }: PageProps<"/dashboard/viewer/suppliers">) {
  return <SuppliersPage role="VIEWER" searchParams={await searchParams} />;
}
