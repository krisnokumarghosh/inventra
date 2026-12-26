import type { Metadata } from "next";
import DispatchView from "@/components/dashboard/dispatch/DispatchView";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function AdminDispatchViewPage({ params }: PageProps<"/dashboard/admin/dispatch/[id]">) {
  return <DispatchView role="ADMIN" id={(await params).id} />;
}
