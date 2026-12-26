import type { Metadata } from "next";
import PurchaseOrdersPage from "@/components/dashboard/purchase-orders/PurchaseOrdersPage";

export const metadata: Metadata = { title: "Purchase orders — Inventra" };

export default async function AdminPurchaseOrdersPage({ searchParams }: PageProps<"/dashboard/admin/purchase-orders">) {
  return <PurchaseOrdersPage role="ADMIN" searchParams={await searchParams} />;
}
