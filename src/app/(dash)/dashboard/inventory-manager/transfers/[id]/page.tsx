import type { Metadata } from "next";
import TransferView from "@/components/dashboard/transfers/TransferView";

export const metadata: Metadata = { title: "Transfer — Inventra" };

export default async function InventoryManagerTransferPage({ params }: PageProps<"/dashboard/inventory-manager/transfers/[id]">) {
  return <TransferView role="INVENTORY_MANAGER" id={(await params).id} />;
}
