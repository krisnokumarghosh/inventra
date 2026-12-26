import type { Metadata } from "next";
import DispatchPage from "@/components/dashboard/dispatch/DispatchPage";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function OwnerDispatchPage({ searchParams }: PageProps<"/dashboard/owner/dispatch">) {
  return <DispatchPage role="OWNER" searchParams={await searchParams} />;
}
