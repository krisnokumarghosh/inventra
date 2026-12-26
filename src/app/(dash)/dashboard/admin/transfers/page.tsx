import type { Metadata } from "next";
import TransfersPage from "@/components/dashboard/transfers/TransfersPage";

export const metadata: Metadata = { title: "Transfers — Inventra" };

export default async function AdminTransfersPage({ searchParams }: PageProps<"/dashboard/admin/transfers">) {
  return <TransfersPage role="ADMIN" searchParams={await searchParams} />;
}
