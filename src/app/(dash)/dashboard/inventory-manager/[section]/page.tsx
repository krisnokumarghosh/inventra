import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/inventory-manager/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function InventoryManagerSectionPage({ params }: PageProps<"/dashboard/inventory-manager/[section]">) {
  return <SectionPlaceholder role="INVENTORY_MANAGER" section={(await params).section} />;
}
