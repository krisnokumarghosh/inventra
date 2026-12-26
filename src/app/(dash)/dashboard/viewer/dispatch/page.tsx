import type { Metadata } from "next";
import DispatchPage from "@/components/dashboard/dispatch/DispatchPage";

export const metadata: Metadata = { title: "Dispatch — Inventra" };

export default async function ViewerDispatchPage({ searchParams }: PageProps<"/dashboard/viewer/dispatch">) {
  return <DispatchPage role="VIEWER" searchParams={await searchParams} />;
}
