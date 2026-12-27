import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function OwnerReturnsPage({ searchParams }: PageProps<"/dashboard/owner/returns">) {
  return <ReturnsPage role="OWNER" searchParams={await searchParams} />;
}
