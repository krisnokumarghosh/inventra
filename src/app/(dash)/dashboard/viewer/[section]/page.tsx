import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/viewer/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function ViewerSectionPage({ params }: PageProps<"/dashboard/viewer/[section]">) {
  return <SectionPlaceholder role="VIEWER" section={(await params).section} />;
}
