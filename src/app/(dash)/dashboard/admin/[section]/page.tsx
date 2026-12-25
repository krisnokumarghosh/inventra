import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/admin/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function AdminSectionPage({ params }: PageProps<"/dashboard/admin/[section]">) {
  return <SectionPlaceholder role="ADMIN" section={(await params).section} />;
}
