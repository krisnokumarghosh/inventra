import type { Metadata } from "next";
import TransfersPage from "@/components/dashboard/transfers/TransfersPage";

export const metadata: Metadata = { title: "Transfers — Inventra" };

export default async function WarehouseManagerTransfersPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/transfers">) {
  return <TransfersPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
