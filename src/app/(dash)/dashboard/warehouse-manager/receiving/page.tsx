import type { Metadata } from "next";
import ReceivingPage from "@/components/dashboard/receiving/ReceivingPage";

export const metadata: Metadata = { title: "Receiving — Inventra" };

export default async function WarehouseManagerReceivingPage({ searchParams }: PageProps<"/dashboard/warehouse-manager/receiving">) {
  return <ReceivingPage role="WAREHOUSE_MANAGER" searchParams={await searchParams} />;
}
