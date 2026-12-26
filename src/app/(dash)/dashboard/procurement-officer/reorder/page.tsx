import type { Metadata } from "next";
import ReorderPage from "@/components/dashboard/reorder/ReorderPage";

export const metadata: Metadata = { title: "Reorder — Inventra" };

export default async function ProcurementOfficerReorderPage({ searchParams }: PageProps<"/dashboard/procurement-officer/reorder">) {
  return <ReorderPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
