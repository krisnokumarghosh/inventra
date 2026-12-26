import type { Metadata } from "next";
import TransfersPage from "@/components/dashboard/transfers/TransfersPage";

export const metadata: Metadata = { title: "Transfers — Inventra" };

export default async function ViewerTransfersPage({ searchParams }: PageProps<"/dashboard/viewer/transfers">) {
  return <TransfersPage role="VIEWER" searchParams={await searchParams} />;
}
