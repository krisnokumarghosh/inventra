import type { Metadata } from "next";
import RequisitionsPage from "@/components/dashboard/requisitions/RequisitionsPage";

export const metadata: Metadata = { title: "Purchase requests — Inventra" };

export default async function ViewerRequisitionsPage({ searchParams }: PageProps<"/dashboard/viewer/requisitions">) {
  return <RequisitionsPage role="VIEWER" searchParams={await searchParams} />;
}
