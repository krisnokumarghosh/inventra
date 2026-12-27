import type { Metadata } from "next";
import CountsPage from "@/components/dashboard/counts/CountsPage";

export const metadata: Metadata = { title: "Cycle counts — Inventra" };

export default async function OwnerCountsPage({ searchParams }: PageProps<"/dashboard/owner/counts">) {
  return <CountsPage role="OWNER" searchParams={await searchParams} />;
}
