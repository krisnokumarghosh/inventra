import type { Metadata } from "next";
import RequisitionsPage from "@/components/dashboard/requisitions/RequisitionsPage";

export const metadata: Metadata = { title: "Purchase requests — Inventra" };

export default async function ProcurementOfficerRequisitionsPage({ searchParams }: PageProps<"/dashboard/procurement-officer/requisitions">) {
  return <RequisitionsPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
