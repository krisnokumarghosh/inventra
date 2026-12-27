import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function WarehouseManagerReturnsPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/returns">) {
  return <ReturnsPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
