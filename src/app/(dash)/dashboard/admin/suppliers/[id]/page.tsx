import type { Metadata } from "next";
import SupplierDetails from "@/components/dashboard/suppliers/SupplierDetails";

export const metadata: Metadata = { title: "Supplier details — Inventra" };

export default async function AdminSupplierPage({ params }: PageProps<"/dashboard/admin/suppliers/[id]">) {
  return <SupplierDetails role="ADMIN" id={(await params).id} />;
}
