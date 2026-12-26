import type { Metadata } from "next";
import ReportsPage from "@/components/dashboard/reports/ReportsPage";

export const metadata: Metadata = { title: "Reports — Inventra" };

export default async function AdminReportsPage({ searchParams }: PageProps<"/dashboard/admin/reports">) {
  return <ReportsPage role="ADMIN" searchParams={await searchParams} />;
}
