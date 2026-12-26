import type { Metadata } from "next";
import PaymentsPage from "@/components/dashboard/payments/PaymentsPage";

export const metadata: Metadata = { title: "Supplier payments — Inventra" };

export default async function OwnerPaymentsPage({ searchParams }: PageProps<"/dashboard/owner/payments">) {
  return <PaymentsPage role="OWNER" searchParams={await searchParams} />;
}
