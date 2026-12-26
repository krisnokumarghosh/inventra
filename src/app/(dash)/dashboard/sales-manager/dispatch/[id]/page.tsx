import type { Metadata } from "next";
import DispatchView from "@/components/dashboard/dispatch/DispatchView";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function SalesManagerDispatchViewPage({ params }: PageProps<"/dashboard/sales-manager/dispatch/[id]">) {
  return <DispatchView role="SALES_MANAGER" id={(await params).id} />;
}
