import type { Metadata } from "next";
import WarehousesPage from "@/components/dashboard/warehouses/WarehousesPage";

export const metadata: Metadata = { title: "Warehouses — Inventra" };

export default async function ViewerWarehousesPage({ searchParams }: PageProps<"/dashboard/viewer/warehouses">) {
  return <WarehousesPage role="VIEWER" searchParams={await searchParams} />;
}
