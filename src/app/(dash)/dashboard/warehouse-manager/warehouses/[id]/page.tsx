import type { Metadata } from "next";
import WarehouseView from "@/components/dashboard/warehouses/WarehouseView";

export const metadata: Metadata = { title: "Warehouse — Inventra" };

export default async function WarehouseManagerWarehousePage({ params, searchParams }: PageProps<"/dashboard/warehouse-manager/warehouses/[id]">) {
  return <WarehouseView role="WAREHOUSE_MANAGER" id={(await params).id} searchParams={await searchParams} />;
}
