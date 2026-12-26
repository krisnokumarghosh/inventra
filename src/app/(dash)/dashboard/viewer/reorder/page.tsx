import type { Metadata } from "next";
import ReorderPage from "@/components/dashboard/reorder/ReorderPage";

export const metadata: Metadata = { title: "Reorder — Inventra" };

export default async function ViewerReorderPage({ searchParams }: PageProps<"/dashboard/viewer/reorder">) {
  return <ReorderPage role="VIEWER" searchParams={await searchParams} />;
}
