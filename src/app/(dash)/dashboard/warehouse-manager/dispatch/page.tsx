import type { Metadata } from "next";
import DispatchPage from "@/components/dashboard/dispatch/DispatchPage";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function WarehouseManagerDispatchPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/dispatch">) {
  return <DispatchPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
