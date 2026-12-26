import type { Metadata } from "next";
import MembersPage from "@/components/dashboard/members/MembersPage";

export const metadata: Metadata = { title: "Members — Inventra" };

export default async function OwnerMembersPage({ searchParams }: PageProps<"/dashboard/owner/members">) {
  return <MembersPage role="OWNER" searchParams={await searchParams} />;
}
