import type { Metadata } from "next";
import RequisitionView from "@/components/dashboard/requisitions/RequisitionView";

export const metadata: Metadata = { title: "Purchase request — Inventra" };

export default async function ViewerRequisitionPage({ params }: PageProps<"/dashboard/viewer/requisitions/[id]">) {
  return <RequisitionView role="VIEWER" id={(await params).id} />;
}
