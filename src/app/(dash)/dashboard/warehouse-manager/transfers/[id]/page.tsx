import type { Metadata } from "next";
import TransferView from "@/components/dashboard/transfers/TransferView";

export const metadata: Metadata = { title: "Transfer — Inventra" };

export default async function WarehouseManagerTransferPage({ params }: PageProps<"/dashboard/warehouse-manager/transfers/[id]">) {
  return <TransferView role="WAREHOUSE_MANAGER" id={(await params).id} />;
}
