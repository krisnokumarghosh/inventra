import SectionPlaceholder, { sectionMetadata } from "@/components/dashboard/SectionPlaceholder";

export async function generateMetadata({ params }: PageProps<"/dashboard/finance-officer/[section]">) {
  return sectionMetadata((await params).section);
}

export default async function FinanceOfficerSectionPage({ params }: PageProps<"/dashboard/finance-officer/[section]">) {
  return <SectionPlaceholder role="FINANCE_OFFICER" section={(await params).section} />;
}
