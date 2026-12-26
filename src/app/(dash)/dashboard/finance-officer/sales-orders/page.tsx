import type { Metadata } from "next";
import SalesOrdersPage from "@/components/dashboard/sales-orders/SalesOrdersPage";

export const metadata: Metadata = { title: "Sales orders — Inventra" };

export default async function FinanceOfficerSalesOrdersPage({ searchParams }: PageProps<"/dashboard/finance-officer/sales-orders">) {
  return <SalesOrdersPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
