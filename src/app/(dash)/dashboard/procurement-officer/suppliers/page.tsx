import type { Metadata } from "next";
import SuppliersPage from "@/components/dashboard/suppliers/SuppliersPage";

export const metadata: Metadata = { title: "Suppliers — Inventra" };

export default async function ProcurementOfficerSuppliersPage({ searchParams }: PageProps<"/dashboard/procurement-officer/suppliers">) {
  return <SuppliersPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
