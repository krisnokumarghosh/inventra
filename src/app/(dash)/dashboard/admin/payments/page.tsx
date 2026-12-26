import type { Metadata } from "next";
import PaymentsPage from "@/components/dashboard/payments/PaymentsPage";

export const metadata: Metadata = { title: "Supplier payments — Inventra" };

export default async function AdminPaymentsPage({ searchParams }: PageProps<"/dashboard/admin/payments">) {
  return <PaymentsPage role="ADMIN" searchParams={await searchParams} />;
}
