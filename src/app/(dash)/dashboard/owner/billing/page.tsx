import type { Metadata } from "next";
import BillingPage from "@/components/dashboard/billing/BillingPage";

export const metadata: Metadata = { title: "Billing — Inventra" };

export default async function OwnerBillingPage({ searchParams }: PageProps<"/dashboard/owner/billing">) {
  const { session_id: sessionId } = await searchParams;
  return <BillingPage role="OWNER" sessionId={typeof sessionId === "string" ? sessionId : undefined} />;
}
