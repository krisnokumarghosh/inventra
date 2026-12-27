import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function AdminReturnViewPage({ params }: PageProps<"/dashboard/admin/returns/[id]">) {
  return <ReturnView role="ADMIN" id={(await params).id} />;
}
