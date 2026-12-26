import type { Metadata } from "next";
import ReceivingOrder from "@/components/dashboard/receiving/ReceivingOrder";

export const metadata: Metadata = { title: "Receive an order — Inventra" };

export default async function AdminReceivingOrderPage({ params }: PageProps<"/dashboard/admin/receiving/[orderId]">) {
  return <ReceivingOrder role="ADMIN" id={(await params).orderId} />;
}
