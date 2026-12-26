import type { Metadata } from "next";
import PurchaseOrderView from "@/components/dashboard/purchase-orders/PurchaseOrderView";

export const metadata: Metadata = { title: "Purchase order — Inventra" };

export default async function OwnerPurchaseOrderPage({ params }: PageProps<"/dashboard/owner/purchase-orders/[id]">) {
  return <PurchaseOrderView role="OWNER" id={(await params).id} />;
}
