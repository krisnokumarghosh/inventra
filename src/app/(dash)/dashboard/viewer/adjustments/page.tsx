import type { Metadata } from "next";
import AdjustmentsPage from "@/components/dashboard/adjustments/AdjustmentsPage";

export const metadata: Metadata = { title: "Adjustments — Inventra" };

export default async function ViewerAdjustmentsPage({ searchParams }: PageProps<"/dashboard/viewer/adjustments">) {
  return <AdjustmentsPage role="VIEWER" searchParams={await searchParams} />;
}
