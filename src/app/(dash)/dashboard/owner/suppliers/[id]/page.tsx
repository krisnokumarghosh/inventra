import type { Metadata } from "next";
import SupplierDetails from "@/components/dashboard/suppliers/SupplierDetails";

export const metadata: Metadata = { title: "Supplier details — Inventra" };

export default async function OwnerSupplierPage({ params }: PageProps<"/dashboard/owner/suppliers/[id]">) {
  return <SupplierDetails role="OWNER" id={(await params).id} />;
}
