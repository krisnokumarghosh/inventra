import type { Metadata } from "next";
import WarehousesPage from "@/components/dashboard/warehouses/WarehousesPage";

export const metadata: Metadata = { title: "Warehouses — Inventra" };

export default async function AdminWarehousesPage({ searchParams }: PageProps<"/dashboard/admin/warehouses">) {
  return <WarehousesPage role="ADMIN" searchParams={await searchParams} />;
}
