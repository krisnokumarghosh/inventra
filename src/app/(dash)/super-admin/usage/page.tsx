import type { Metadata } from "next";
import UsagePage from "@/components/super-admin/usage/UsagePage";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import type { SearchParams } from "@/lib/list";

export const metadata: Metadata = { title: "Usage — Inventra" };

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireSuperAdmin();

  return <UsagePage searchParams={await searchParams} />;
}
