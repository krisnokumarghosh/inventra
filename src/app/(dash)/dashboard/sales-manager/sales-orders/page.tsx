import type { Metadata } from "next";
import SalesOrdersPage from "@/components/dashboard/sales-orders/SalesOrdersPage";

export const metadata: Metadata = { title: "Sales orders — Inventra" };

export default async function SalesManagerSalesOrdersPage({ searchParams }: PageProps<"/dashboard/sales-manager/sales-orders">) {
  return <SalesOrdersPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
