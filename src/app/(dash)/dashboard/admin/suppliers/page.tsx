import type { Metadata } from "next";
import SuppliersPage from "@/components/dashboard/suppliers/SuppliersPage";

export const metadata: Metadata = { title: "Suppliers — Inventra" };

export default async function AdminSuppliersPage({ searchParams }: PageProps<"/dashboard/admin/suppliers">) {
  return <SuppliersPage role="ADMIN" searchParams={await searchParams} />;
}
