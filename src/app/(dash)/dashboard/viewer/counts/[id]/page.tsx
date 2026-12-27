import type { Metadata } from "next";
import CountView from "@/components/dashboard/counts/CountView";

export const metadata: Metadata = { title: "Cycle count — Inventra" };

export default async function ViewerCountPage({ params }: PageProps<"/dashboard/viewer/counts/[id]">) {
  return <CountView role="VIEWER" id={(await params).id} />;
}
