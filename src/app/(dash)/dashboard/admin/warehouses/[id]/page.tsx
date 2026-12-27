import type { Metadata } from "next";
import WarehouseView from "@/components/dashboard/warehouses/WarehouseView";

export const metadata: Metadata = { title: "Warehouse — Inventra" };

export default async function AdminWarehousePage({ params, searchParams }: PageProps<"/dashboard/admin/warehouses/[id]">) {
  return <WarehouseView role="ADMIN" id={(await params).id} searchParams={await searchParams} />;
}
