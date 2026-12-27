import type { Metadata } from "next";
import WarehouseView from "@/components/dashboard/warehouses/WarehouseView";

export const metadata: Metadata = { title: "Warehouse — Inventra" };

export default async function ViewerWarehousePage({ params, searchParams }: PageProps<"/dashboard/viewer/warehouses/[id]">) {
  return <WarehouseView role="VIEWER" id={(await params).id} searchParams={await searchParams} />;
}
