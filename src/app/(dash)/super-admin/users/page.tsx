import type { Metadata } from "next";
import type { SearchParams } from "@/lib/list";
import UsersPage from "@/components/super-admin/users/UsersPage";

export const metadata: Metadata = { title: "Users — Inventra" };

export default async function SuperAdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <UsersPage searchParams={await searchParams} />;
}
