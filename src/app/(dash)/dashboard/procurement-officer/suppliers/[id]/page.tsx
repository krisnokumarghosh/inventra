import type { Metadata } from "next";
import SupplierDetails from "@/components/dashboard/suppliers/SupplierDetails";

export const metadata: Metadata = { title: "Supplier details — Inventra" };

export default async function ProcurementOfficerSupplierPage({ params }: PageProps<"/dashboard/procurement-officer/suppliers/[id]">) {
  return <SupplierDetails role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
