import type { Metadata } from "next";
import ReceivingPage from "@/components/dashboard/receiving/ReceivingPage";

export const metadata: Metadata = { title: "Receiving — Inventra" };

export default async function AdminReceivingPage({ searchParams }: PageProps<"/dashboard/admin/receiving">) {
  return <ReceivingPage role="ADMIN" searchParams={await searchParams} />;
}
