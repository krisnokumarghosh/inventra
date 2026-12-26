import type { Metadata } from "next";
import ReceivingOrder from "@/components/dashboard/receiving/ReceivingOrder";

export const metadata: Metadata = { title: "Receive an order — Inventra" };

export default async function WarehouseManagerReceivingOrderPage({ params }: PageProps<"/dashboard/warehouse-manager/receiving/[orderId]">) {
  return <ReceivingOrder role="WAREHOUSE_MANAGER" id={(await params).orderId} />;
}
