import type { Metadata } from "next";
import SalesOrdersPage from "@/components/dashboard/sales-orders/SalesOrdersPage";

export const metadata: Metadata = { title: "Sales orders — Inventra" };

export default async function OwnerSalesOrdersPage({ searchParams }: PageProps<"/dashboard/owner/sales-orders">) {
  return <SalesOrdersPage role="OWNER" searchParams={await searchParams} />;
}
