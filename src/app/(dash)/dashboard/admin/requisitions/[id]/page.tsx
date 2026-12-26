import type { Metadata } from "next";
import RequisitionView from "@/components/dashboard/requisitions/RequisitionView";

export const metadata: Metadata = { title: "Purchase request — Inventra" };

export default async function AdminRequisitionPage({ params }: PageProps<"/dashboard/admin/requisitions/[id]">) {
  return <RequisitionView role="ADMIN" id={(await params).id} />;
}
