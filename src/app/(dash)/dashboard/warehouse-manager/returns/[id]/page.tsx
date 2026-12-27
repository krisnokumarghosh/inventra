import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function WarehouseManagerReturnViewPage({ params }: PageProps<"/dashboard/warehouse-manager/returns/[id]">) {
  return <ReturnView role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
