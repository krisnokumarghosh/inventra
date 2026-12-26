import type { Metadata } from "next";
import ReceivingPage from "@/components/dashboard/receiving/ReceivingPage";

export const metadata: Metadata = { title: "Receiving — Inventra" };

export default async function ViewerReceivingPage({ searchParams }: PageProps<"/dashboard/viewer/receiving">) {
  return <ReceivingPage role="VIEWER" searchParams={await searchParams} />;
}
