import type { Metadata } from "next";
import AdjustmentsPage from "@/components/dashboard/adjustments/AdjustmentsPage";

export const metadata: Metadata = { title: "Adjustments — Inventra" };

export default async function OwnerAdjustmentsPage({ searchParams }: PageProps<"/dashboard/owner/adjustments">) {
  return <AdjustmentsPage role="OWNER" searchParams={await searchParams} />;
}
