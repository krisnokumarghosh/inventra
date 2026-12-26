import type { Metadata } from "next";
import ReceivingOrder from "@/components/dashboard/receiving/ReceivingOrder";

export const metadata: Metadata = { title: "Receive an order — Inventra" };

export default async function ProcurementOfficerReceivingOrderPage({ params }: PageProps<"/dashboard/procurement-officer/receiving/[orderId]">) {
  return <ReceivingOrder role="PROCUREMENT_OFFICER" id={(await params).orderId} />;
}
