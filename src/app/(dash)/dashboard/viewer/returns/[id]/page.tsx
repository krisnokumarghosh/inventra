import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function ViewerReturnViewPage({ params }: PageProps<"/dashboard/viewer/returns/[id]">) {
  return <ReturnView role="VIEWER" id={(await params).id} />;
}
