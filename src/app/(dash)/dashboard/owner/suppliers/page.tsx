import type { Metadata } from "next";
import SuppliersPage from "@/components/dashboard/suppliers/SuppliersPage";

export const metadata: Metadata = { title: "Suppliers — Inventra" };

export default async function OwnerSuppliersPage({ searchParams }: PageProps<"/dashboard/owner/suppliers">) {
  return <SuppliersPage role="OWNER" searchParams={await searchParams} />;
}
