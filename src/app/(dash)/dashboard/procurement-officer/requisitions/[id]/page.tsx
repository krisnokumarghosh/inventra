import type { Metadata } from "next";
import RequisitionView from "@/components/dashboard/requisitions/RequisitionView";

export const metadata: Metadata = { title: "Purchase request — Inventra" };

export default async function ProcurementOfficerRequisitionPage({ params }: PageProps<"/dashboard/procurement-officer/requisitions/[id]">) {
  return <RequisitionView role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
