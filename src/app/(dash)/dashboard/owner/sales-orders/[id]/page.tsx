import type { Metadata } from "next";
import SalesOrderView from "@/components/dashboard/sales-orders/SalesOrderView";

export const metadata: Metadata = { title: "Sales order — Inventra" };

export default async function OwnerSalesOrderPage({ params }: PageProps<"/dashboard/owner/sales-orders/[id]">) {
  return <SalesOrderView role="OWNER" id={(await params).id} />;
}
