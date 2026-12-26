import type { Metadata } from "next";
import ReceivingOrder from "@/components/dashboard/receiving/ReceivingOrder";

export const metadata: Metadata = { title: "Receive an order — Inventra" };

export default async function ViewerReceivingOrderPage({ params }: PageProps<"/dashboard/viewer/receiving/[orderId]">) {
  return <ReceivingOrder role="VIEWER" id={(await params).orderId} />;
}
