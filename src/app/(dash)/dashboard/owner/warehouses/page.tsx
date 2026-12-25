import type { Metadata } from "next";
import WarehousesPage from "@/components/dashboard/warehouses/WarehousesPage";

export const metadata: Metadata = { title: "Warehouses — Inventra" };

export default async function OwnerWarehousesPage({ searchParams }: PageProps<"/dashboard/owner/warehouses">) {
  return <WarehousesPage role="OWNER" searchParams={await searchParams} />;
}
