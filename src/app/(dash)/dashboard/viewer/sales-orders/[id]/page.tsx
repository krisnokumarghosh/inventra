import type { Metadata } from "next";
import SalesOrderView from "@/components/dashboard/sales-orders/SalesOrderView";

export const metadata: Metadata = { title: "Sales order — Inventra" };

export default async function ViewerSalesOrderPage({ params }: PageProps<"/dashboard/viewer/sales-orders/[id]">) {
  return <SalesOrderView role="VIEWER" id={(await params).id} />;
}
