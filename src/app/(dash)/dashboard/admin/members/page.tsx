import type { Metadata } from "next";
import MembersPage from "@/components/dashboard/members/MembersPage";

export const metadata: Metadata = { title: "Members — Inventra" };

export default async function AdminMembersPage({ searchParams }: PageProps<"/dashboard/admin/members">) {
  return <MembersPage role="ADMIN" searchParams={await searchParams} />;
}
