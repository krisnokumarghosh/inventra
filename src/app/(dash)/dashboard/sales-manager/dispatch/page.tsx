import type { Metadata } from "next";
import DispatchPage from "@/components/dashboard/dispatch/DispatchPage";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function SalesManagerDispatchPage({ searchParams }: PageProps<"/dashboard/sales-manager/dispatch">) {
  return <DispatchPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
