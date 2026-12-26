import type { Metadata } from "next";
import PurchaseOrderView from "@/components/dashboard/purchase-orders/PurchaseOrderView";

export const metadata: Metadata = { title: "Purchase order — Inventra" };

export default async function AdminPurchaseOrderPage({ params }: PageProps<"/dashboard/admin/purchase-orders/[id]">) {
  return <PurchaseOrderView role="ADMIN" id={(await params).id} />;
}
