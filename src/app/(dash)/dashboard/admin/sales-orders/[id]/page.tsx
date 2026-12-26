import type { Metadata } from "next";
import SalesOrderView from "@/components/dashboard/sales-orders/SalesOrderView";

export const metadata: Metadata = { title: "Sales order — Inventra" };

export default async function AdminSalesOrderPage({ params }: PageProps<"/dashboard/admin/sales-orders/[id]">) {
  return <SalesOrderView role="ADMIN" id={(await params).id} />;
}
