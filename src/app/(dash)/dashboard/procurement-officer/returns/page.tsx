import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function ProcurementOfficerReturnsPage({ searchParams }: PageProps<"/dashboard/procurement-officer/returns">) {
  return <ReturnsPage role="PROCUREMENT_OFFICER" searchParams={await searchParams} />;
}
