import type { Metadata } from "next";
import SupplierDetails from "@/components/dashboard/suppliers/SupplierDetails";

export const metadata: Metadata = { title: "Supplier details — Inventra" };

export default async function FinanceOfficerSupplierPage({ params }: PageProps<"/dashboard/finance-officer/suppliers/[id]">) {
  return <SupplierDetails role="FINANCE_OFFICER" id={(await params).id} />;
}
