import type { Metadata } from "next";
import PurchaseOrdersPage from "@/components/dashboard/purchase-orders/PurchaseOrdersPage";

export const metadata: Metadata = { title: "Purchase orders — Inventra" };

export default async function ViewerPurchaseOrdersPage({ searchParams }: PageProps<"/dashboard/viewer/purchase-orders">) {
  return <PurchaseOrdersPage role="VIEWER" searchParams={await searchParams} />;
}
