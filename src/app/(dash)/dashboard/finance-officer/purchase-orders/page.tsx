import type { Metadata } from "next";
import PurchaseOrdersPage from "@/components/dashboard/purchase-orders/PurchaseOrdersPage";

export const metadata: Metadata = { title: "Purchase orders — Inventra" };

export default async function FinanceOfficerPurchaseOrdersPage({ searchParams }: PageProps<"/dashboard/finance-officer/purchase-orders">) {
  return <PurchaseOrdersPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
