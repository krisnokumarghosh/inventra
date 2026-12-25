import type { Metadata } from "next";
import AdjustmentsPage from "@/components/dashboard/adjustments/AdjustmentsPage";

export const metadata: Metadata = { title: "Adjustments — Inventra" };

export default async function AdminAdjustmentsPage({ searchParams }: PageProps<"/dashboard/admin/adjustments">) {
  return <AdjustmentsPage role="ADMIN" searchParams={await searchParams} />;
}
