import type { Metadata } from "next";
import SupplierDetails from "@/components/dashboard/suppliers/SupplierDetails";

export const metadata: Metadata = { title: "Supplier details — Inventra" };

export default async function ViewerSupplierPage({ params }: PageProps<"/dashboard/viewer/suppliers/[id]">) {
  return <SupplierDetails role="VIEWER" id={(await params).id} />;
}
