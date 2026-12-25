import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/procurement-officer/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function ProcurementOfficerSectionPage({ params }: PageProps<"/dashboard/procurement-officer/[section]">) {
  return <SectionPlaceholder role="PROCUREMENT_OFFICER" section={(await params).section} />;
}
