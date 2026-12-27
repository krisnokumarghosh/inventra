import type { Metadata } from "next";
import CountView from "@/components/dashboard/counts/CountView";

export const metadata: Metadata = { title: "Cycle count — Inventra" };

export default async function OwnerCountPage({ params }: PageProps<"/dashboard/owner/counts/[id]">) {
  return <CountView role="OWNER" id={(await params).id} />;
}
