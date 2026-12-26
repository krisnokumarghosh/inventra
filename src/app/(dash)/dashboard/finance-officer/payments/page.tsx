import type { Metadata } from "next";
import PaymentsPage from "@/components/dashboard/payments/PaymentsPage";

export const metadata: Metadata = { title: "Supplier payments — Inventra" };

export default async function FinanceOfficerPaymentsPage({ searchParams }: PageProps<"/dashboard/finance-officer/payments">) {
  return <PaymentsPage role="FINANCE_OFFICER" searchParams={await searchParams} />;
}
