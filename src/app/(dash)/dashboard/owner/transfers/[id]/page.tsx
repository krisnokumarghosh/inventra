import type { Metadata } from "next";
import TransferView from "@/components/dashboard/transfers/TransferView";

export const metadata: Metadata = { title: "Transfer — Inventra" };

export default async function OwnerTransferPage({ params }: PageProps<"/dashboard/owner/transfers/[id]">) {
  return <TransferView role="OWNER" id={(await params).id} />;
}
