import type { Metadata } from "next";
import OrganizationDetails from "@/components/super-admin/organizations/OrganizationDetails";

export const metadata: Metadata = { title: "Organization details — Inventra" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SuperAdminOrganizationPage({ params, searchParams }: Props) {
  return <OrganizationDetails id={(await params).id} searchParams={await searchParams} />;
}
