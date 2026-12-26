import type { Metadata } from "next";
import PurchaseOrdersPage from "@/components/dashboard/purchase-orders/PurchaseOrdersPage";

export const metadata: Metadata = { title: "Purchase orders — Inventra" };

export default async function ProcurementOfficerPurchaseOrdersPage({ searchParams }: PageProps<"/dashboard/procurement-officer/purchase-orders">) {
  return <PurchaseOrdersPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
