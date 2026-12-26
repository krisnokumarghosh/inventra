import type { Metadata } from "next";
import ReorderPage from "@/components/dashboard/reorder/ReorderPage";

export const metadata: Metadata = { title: "Reorder — Inventra" };

export default async function OwnerReorderPage({ searchParams }: PageProps<"/dashboard/owner/reorder">) {
  return <ReorderPage role="OWNER" searchParams={await searchParams} />;
}
