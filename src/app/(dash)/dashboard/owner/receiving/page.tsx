import type { Metadata } from "next";
import ReceivingPage from "@/components/dashboard/receiving/ReceivingPage";

export const metadata: Metadata = { title: "Receiving — Inventra" };

export default async function OwnerReceivingPage({ searchParams }: PageProps<"/dashboard/owner/receiving">) {
  return <ReceivingPage role="OWNER" searchParams={await searchParams} />;
}
