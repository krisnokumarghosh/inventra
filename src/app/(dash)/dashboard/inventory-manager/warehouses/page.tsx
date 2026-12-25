import type { Metadata } from "next";
import WarehousesPage from "@/components/dashboard/warehouses/WarehousesPage";

export const metadata: Metadata = { title: "Warehouses — Inventra" };

export default async function InventoryManagerWarehousesPage({ searchParams }: PageProps<"/dashboard/inventory-manager/warehouses">) {
  return <WarehousesPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
