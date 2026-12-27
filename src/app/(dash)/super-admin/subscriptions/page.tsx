import type { Metadata } from "next";
import type { SearchParams } from "@/lib/list";
import SubscriptionsPage from "@/components/super-admin/subscriptions/SubscriptionsPage";

export const metadata: Metadata = { title: "Subscriptions — Inventra" };

export default async function SuperAdminSubscriptionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <SubscriptionsPage searchParams={await searchParams} />;
}
