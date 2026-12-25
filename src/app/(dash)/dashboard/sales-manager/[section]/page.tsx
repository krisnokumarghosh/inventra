import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/sales-manager/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function SalesManagerSectionPage({ params }: PageProps<"/dashboard/sales-manager/[section]">) {
  return <SectionPlaceholder role="SALES_MANAGER" section={(await params).section} />;
}
