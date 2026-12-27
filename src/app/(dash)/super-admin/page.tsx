import type { Metadata } from "next";
import OverviewPage from "@/components/super-admin/overview/OverviewPage";
import { requireSuperAdmin } from "@/lib/core/super-admin";

export const metadata: Metadata = { title: "Platform overview — Inventra" };

export default async function Page() {
  await requireSuperAdmin();

  return <OverviewPage />;
}
