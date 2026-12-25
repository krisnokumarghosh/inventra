import type { Metadata } from "next";
import WarehousesPage from "@/components/dashboard/warehouses/WarehousesPage";

export const metadata: Metadata = { title: "Warehouses — Inventra" };

export default async function WarehouseManagerWarehousesPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/warehouses">) {
  return <WarehousesPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
