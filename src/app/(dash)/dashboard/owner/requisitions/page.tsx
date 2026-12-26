import type { Metadata } from "next";
import RequisitionsPage from "@/components/dashboard/requisitions/RequisitionsPage";

export const metadata: Metadata = { title: "Purchase requests — Inventra" };

export default async function OwnerRequisitionsPage({ searchParams }: PageProps<"/dashboard/owner/requisitions">) {
  return <RequisitionsPage role="OWNER" searchParams={await searchParams} />;
}
