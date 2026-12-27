import type { Metadata } from "next";
import ReturnsPage from "@/components/dashboard/returns/ReturnsPage";

export const metadata: Metadata = { title: "Returns — Inventra" };

export default async function ViewerReturnsPage({ searchParams }: PageProps<"/dashboard/viewer/returns">) {
  return <ReturnsPage role="VIEWER" searchParams={await searchParams} />;
}
