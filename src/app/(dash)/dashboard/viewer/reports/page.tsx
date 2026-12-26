import type { Metadata } from "next";
import ReportsPage from "@/components/dashboard/reports/ReportsPage";

export const metadata: Metadata = { title: "Reports — Inventra" };

export default async function ViewerReportsPage({ searchParams }: PageProps<"/dashboard/viewer/reports">) {
  return <ReportsPage role="VIEWER" searchParams={await searchParams} />;
}
