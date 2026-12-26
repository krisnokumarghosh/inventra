import type { Metadata } from "next";
import ReceivingOrder from "@/components/dashboard/receiving/ReceivingOrder";

export const metadata: Metadata = { title: "Receive an order — Inventra" };

export default async function OwnerReceivingOrderPage({ params }: PageProps<"/dashboard/owner/receiving/[orderId]">) {
  return <ReceivingOrder role="OWNER" id={(await params).orderId} />;
}
