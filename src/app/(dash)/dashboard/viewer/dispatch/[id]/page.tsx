import type { Metadata } from "next";
import DispatchView from "@/components/dashboard/dispatch/DispatchView";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function ViewerDispatchViewPage({ params }: PageProps<"/dashboard/viewer/dispatch/[id]">) {
  return <DispatchView role="VIEWER" id={(await params).id} />;
}
