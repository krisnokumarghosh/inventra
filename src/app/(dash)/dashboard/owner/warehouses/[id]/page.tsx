import type { Metadata } from "next";
import WarehouseView from "@/components/dashboard/warehouses/WarehouseView";

export const metadata: Metadata = { title: "Warehouse — Inventra" };

export default async function OwnerWarehousePage({ params, searchParams }: PageProps<"/dashboard/owner/warehouses/[id]">) {
  return <WarehouseView role="OWNER" id={(await params).id} searchParams={await searchParams} />;
}
