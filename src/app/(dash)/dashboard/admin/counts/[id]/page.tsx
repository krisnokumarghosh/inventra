import type { Metadata } from "next";
import CountView from "@/components/dashboard/counts/CountView";

export const metadata: Metadata = { title: "Cycle count — Inventra" };

export default async function AdminCountPage({ params }: PageProps<"/dashboard/admin/counts/[id]">) {
  return <CountView role="ADMIN" id={(await params).id} />;
}
