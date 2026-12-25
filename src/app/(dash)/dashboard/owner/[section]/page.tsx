import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/owner/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function OwnerSectionPage({ params }: PageProps<"/dashboard/owner/[section]">) {
  return <SectionPlaceholder role="OWNER" section={(await params).section} />;
}
