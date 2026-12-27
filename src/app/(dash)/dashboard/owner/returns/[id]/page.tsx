import type { Metadata } from "next";
import ReturnView from "@/components/dashboard/returns/ReturnView";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function OwnerReturnViewPage({ params }: PageProps<"/dashboard/owner/returns/[id]">) {
  return <ReturnView role="OWNER" id={(await params).id} />;
}
