import type { Metadata } from "next";
import PurchaseOrdersPage from "@/components/dashboard/purchase-orders/PurchaseOrdersPage";

export const metadata: Metadata = { title: "Purchase orders — Inventra" };

export default async function OwnerPurchaseOrdersPage({ searchParams }: PageProps<"/dashboard/owner/purchase-orders">) {
  return <PurchaseOrdersPage role="OWNER" searchParams={await searchParams} />;
}
