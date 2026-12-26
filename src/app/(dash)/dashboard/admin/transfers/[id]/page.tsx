import type { Metadata } from "next";
import TransferView from "@/components/dashboard/transfers/TransferView";

export const metadata: Metadata = { title: "Transfer — Inventra" };

export default async function AdminTransferPage({ params }: PageProps<"/dashboard/admin/transfers/[id]">) {
  return <TransferView role="ADMIN" id={(await params).id} />;
}
