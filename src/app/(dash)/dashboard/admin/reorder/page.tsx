import type { Metadata } from "next";
import ReorderPage from "@/components/dashboard/reorder/ReorderPage";

export const metadata: Metadata = { title: "Reorder — Inventra" };

export default async function AdminReorderPage({ searchParams }: PageProps<"/dashboard/admin/reorder">) {
  return <ReorderPage role="ADMIN" searchParams={await searchParams} />;
}
