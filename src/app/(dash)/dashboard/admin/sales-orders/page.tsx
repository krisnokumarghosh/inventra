import type { Metadata } from "next";
import SalesOrdersPage from "@/components/dashboard/sales-orders/SalesOrdersPage";

export const metadata: Metadata = { title: "Sales orders — Inventra" };

export default async function AdminSalesOrdersPage({ searchParams }: PageProps<"/dashboard/admin/sales-orders">) {
  return <SalesOrdersPage role="ADMIN" searchParams={await searchParams} />;
}
