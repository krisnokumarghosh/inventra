import type { Metadata } from "next";
import PurchaseOrderView from "@/components/dashboard/purchase-orders/PurchaseOrderView";

export const metadata: Metadata = { title: "Purchase order — Inventra" };

export default async function ProcurementOfficerPurchaseOrderPage({ params }: PageProps<"/dashboard/procurement-officer/purchase-orders/[id]">) {
  return <PurchaseOrderView role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
