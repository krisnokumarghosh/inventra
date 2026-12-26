import type { Metadata } from "next";
import SalesOrdersPage from "@/components/dashboard/sales-orders/SalesOrdersPage";

export const metadata: Metadata = { title: "Sales orders — Inventra" };

export default async function ViewerSalesOrdersPage({ searchParams }: PageProps<"/dashboard/viewer/sales-orders">) {
  return <SalesOrdersPage role="VIEWER" searchParams={await searchParams} />;
}
