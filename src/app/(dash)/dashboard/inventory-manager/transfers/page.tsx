import type { Metadata } from "next";
import TransfersPage from "@/components/dashboard/transfers/TransfersPage";

export const metadata: Metadata = { title: "Transfers — Inventra" };

export default async function InventoryManagerTransfersPage({ searchParams }: PageProps<"/dashboard/inventory-manager/transfers">) {
  return <TransfersPage role="INVENTORY_MANAGER" searchParams={await searchParams} />;
}
