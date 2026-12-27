import type { Metadata } from "next";
import CountsPage from "@/components/dashboard/counts/CountsPage";

export const metadata: Metadata = { title: "Cycle counts — Inventra" };

export default async function ViewerCountsPage({ searchParams }: PageProps<"/dashboard/viewer/counts">) {
  return <CountsPage role="VIEWER" searchParams={await searchParams} />;
}
