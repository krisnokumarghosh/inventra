import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function SalesManagerReturnViewPage({ params }: PageProps<"/dashboard/sales-manager/returns/[id]">) {
  return <ReturnView role="SALES_MANAGER" id={(await params).id} />;
}
