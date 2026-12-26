import type { Metadata } from "next";
import PurchaseOrderView from "@/components/dashboard/purchase-orders/PurchaseOrderView";

export const metadata: Metadata = { title: "Purchase order — Inventra" };

export default async function ViewerPurchaseOrderPage({ params }: PageProps<"/dashboard/viewer/purchase-orders/[id]">) {
  return <PurchaseOrderView role="VIEWER" id={(await params).id} />;
}
