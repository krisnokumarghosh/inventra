import type { Metadata } from "next";
import DashboardHome from "@/components/dashboard/DashboardHome";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = {
  title: "Dashboard — Inventra",
};

export default async function OwnerPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <DashboardHome role="OWNER" searchParams={await searchParams} />;
}
