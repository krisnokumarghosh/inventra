import type { Metadata } from "next";
import ValuationPage from "@/components/dashboard/valuation/ValuationPage";

export const metadata: Metadata = { title: "Stock value — Inventra" };

export default async function AdminValuationPage({ searchParams }: PageProps<"/dashboard/admin/valuation">) {
  return <ValuationPage role="ADMIN" searchParams={await searchParams} />;
}
