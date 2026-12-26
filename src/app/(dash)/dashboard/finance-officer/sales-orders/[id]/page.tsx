import type { Metadata } from "next";
import SalesOrderView from "@/components/dashboard/sales-orders/SalesOrderView";

export const metadata: Metadata = { title: "Sales order — Inventra" };

export default async function FinanceOfficerSalesOrderPage({ params }: PageProps<"/dashboard/finance-officer/sales-orders/[id]">) {
  return <SalesOrderView role="FINANCE_OFFICER" id={(await params).id} />;
}
