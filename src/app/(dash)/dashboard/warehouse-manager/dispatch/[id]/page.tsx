import type { Metadata } from "next";
import DispatchView from "@/components/dashboard/dispatch/DispatchView";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function WarehouseManagerDispatchViewPage({ params }: PageProps<"/dashboard/warehouse-manager/dispatch/[id]">) {
  return <DispatchView role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
