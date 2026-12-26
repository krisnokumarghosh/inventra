import type { Metadata } from "next";
import PurchaseOrderView from "@/components/dashboard/purchase-orders/PurchaseOrderView";

export const metadata: Metadata = { title: "Purchase order — Inventra" };

export default async function FinanceOfficerPurchaseOrderPage({ params }: PageProps<"/dashboard/finance-officer/purchase-orders/[id]">) {
  return <PurchaseOrderView role="FINANCE_OFFICER" id={(await params).id} />;
}
