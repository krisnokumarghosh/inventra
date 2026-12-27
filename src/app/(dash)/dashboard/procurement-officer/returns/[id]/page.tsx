import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function ProcurementOfficerReturnViewPage({ params }: PageProps<"/dashboard/procurement-officer/returns/[id]">) {
  return <ReturnView role="PROCUREMENT_OFFICER" id={(await params).id} />;
}
