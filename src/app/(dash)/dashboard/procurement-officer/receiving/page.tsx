import type { Metadata } from "next";
import ReceivingPage from "@/components/dashboard/receiving/ReceivingPage";

export const metadata: Metadata = { title: "Receiving — Inventra" };

export default async function ProcurementOfficerReceivingPage({ searchParams }: PageProps<"/dashboard/procurement-officer/receiving">) {
  return <ReceivingPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
