import type { Metadata } from "next";
import DispatchView from "@/components/dashboard/dispatch/DispatchView";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function OwnerDispatchViewPage({ params }: PageProps<"/dashboard/owner/dispatch/[id]">) {
  return <DispatchView role="OWNER" id={(await params).id} />;
}
