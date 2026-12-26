import type { Metadata } from "next";
import PaymentsPage from "@/components/dashboard/payments/PaymentsPage";

export const metadata: Metadata = { title: "Supplier payments — Inventra" };

export default async function ViewerPaymentsPage({ searchParams }: PageProps<"/dashboard/viewer/payments">) {
  return <PaymentsPage role="VIEWER" searchParams={await searchParams} />;
}
