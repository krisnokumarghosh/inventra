import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/warehouse-manager/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function WarehouseManagerSectionPage({ params }: PageProps<"/dashboard/warehouse-manager/[section]">) {
  return <SectionPlaceholder role="WAREHOUSE_MANAGER" section={(await params).section} />;
}
