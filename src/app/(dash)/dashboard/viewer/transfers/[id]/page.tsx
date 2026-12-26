import type { Metadata } from "next";
import TransferView from "@/components/dashboard/transfers/TransferView";

export const metadata: Metadata = { title: "Transfer — Inventra" };

export default async function ViewerTransferPage({ params }: PageProps<"/dashboard/viewer/transfers/[id]">) {
  return <TransferView role="VIEWER" id={(await params).id} />;
}
