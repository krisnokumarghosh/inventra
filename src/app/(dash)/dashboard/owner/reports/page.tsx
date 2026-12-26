import type { Metadata } from "next";
import ReportsPage from "@/components/dashboard/reports/ReportsPage";

export const metadata: Metadata = { title: "Reports — Inventra" };

export default async function OwnerReportsPage({ searchParams }: PageProps<"/dashboard/owner/reports">) {
  return <ReportsPage role="OWNER" searchParams={await searchParams} />;
}
