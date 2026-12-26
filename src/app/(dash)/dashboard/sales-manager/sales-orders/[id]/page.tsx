import type { Metadata } from "next";
import SalesOrderView from "@/components/dashboard/sales-orders/SalesOrderView";

export const metadata: Metadata = { title: "Sales order — Inventra" };

export default async function SalesManagerSalesOrderPage({ params }: PageProps<"/dashboard/sales-manager/sales-orders/[id]">) {
  return <SalesOrderView role="SALES_MANAGER" id={(await params).id} />;
}
