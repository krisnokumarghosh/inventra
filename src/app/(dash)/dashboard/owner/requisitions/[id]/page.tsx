import type { Metadata } from "next";
import RequisitionView from "@/components/dashboard/requisitions/RequisitionView";

export const metadata: Metadata = { title: "Purchase request — Inventra" };

export default async function OwnerRequisitionPage({ params }: PageProps<"/dashboard/owner/requisitions/[id]">) {
  return <RequisitionView role="OWNER" id={(await params).id} />;
}
