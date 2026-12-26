import type { Metadata } from "next";
import DispatchPage from "@/components/dashboard/dispatch/DispatchPage";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function AdminDispatchPage({ searchParams }: PageProps<"/dashboard/admin/dispatch">) {
  return <DispatchPage role="ADMIN" searchParams={await searchParams} />;
}
