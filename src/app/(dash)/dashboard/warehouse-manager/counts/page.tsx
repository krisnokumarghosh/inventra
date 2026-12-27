import type { Metadata } from "next";
import CountsPage from "@/components/dashboard/counts/CountsPage";

export const metadata: Metadata = { title: "Cycle counts — Inventra" };

export default async function WarehouseManagerCountsPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/counts">) {
  return <CountsPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
