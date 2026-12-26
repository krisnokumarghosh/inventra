import type { Metadata } from "next";
import RequisitionsPage from "@/components/dashboard/requisitions/RequisitionsPage";

export const metadata: Metadata = { title: "Purchase requests — Inventra" };

export default async function AdminRequisitionsPage({ searchParams }: PageProps<"/dashboard/admin/requisitions">) {
  return <RequisitionsPage role="ADMIN" searchParams={await searchParams} />;
}
