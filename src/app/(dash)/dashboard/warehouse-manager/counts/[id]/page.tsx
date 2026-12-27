import type { Metadata } from "next";
import CountView from "@/components/dashboard/counts/CountView";

export const metadata: Metadata = { title: "Cycle count — Inventra" };

export default async function WarehouseManagerCountPage({ params }: PageProps<"/dashboard/warehouse-manager/counts/[id]">) {
  return <CountView role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
