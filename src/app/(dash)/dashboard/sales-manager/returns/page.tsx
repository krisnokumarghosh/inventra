import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function SalesManagerReturnsPage({ searchParams }: PageProps<"/dashboard/sales-manager/returns">) {
  return <ReturnsPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
