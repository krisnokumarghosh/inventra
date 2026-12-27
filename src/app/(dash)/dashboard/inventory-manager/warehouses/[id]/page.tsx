import type { Metadata } from "next";
import WarehouseView from "@/components/dashboard/warehouses/WarehouseView";

export const metadata: Metadata = { title: "Warehouse — Inventra" };

export default async function InventoryManagerWarehousePage({ params, searchParams }: PageProps<"/dashboard/inventory-manager/warehouses/[id]">) {
  return <WarehouseView role="INVENTORY_MANAGER" id={(await params).id} searchParams={await searchParams} />;
}
