import type { Metadata } from "next";
import CountsPage from "@/components/dashboard/counts/CountsPage";

export const metadata: Metadata = { title: "Cycle counts — Inventra" };

export default async function AdminCountsPage({ searchParams }: PageProps<"/dashboard/admin/counts">) {
  return <CountsPage role="ADMIN" searchParams={await searchParams} />;
}
