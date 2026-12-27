import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function AdminReturnsPage({ searchParams }: PageProps<"/dashboard/admin/returns">) {
  return <ReturnsPage role="ADMIN" searchParams={await searchParams} />;
}
