import type { Metadata } from "next";
import SuppliersPage from "@/components/dashboard/suppliers/SuppliersPage";

export const metadata: Metadata = { title: "Suppliers — Inventra" };

export default async function FinanceOfficerSuppliersPage({ searchParams }: PageProps<"/dashboard/finance-officer/suppliers">) {
  return <SuppliersPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
