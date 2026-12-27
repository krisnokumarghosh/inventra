import Link from "next/link";
import { Scale } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { NewQuotation } from "@/components/dashboard/quotations/QuotationActions";
import QuotationCompare from "@/components/dashboard/quotations/QuotationCompare";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { QUOTATION_FILTER, QUOTATION_STATUS, canEditQuotations, quotationCode, type QuotationComparison, type QuotationList, type QuotationOptions } from "@/lib/quotation";
import { todayIn } from "@/lib/stock";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(QUOTATION_STATUS).map(([value, { label }]) => ({ value, label }))];

const TAB = "-mb-px inline-flex h-10 items-center border-b-2 px-3 font-bold transition-colors duration-300";
const TAB_ACTIVE = "border-green text-ink";
const TAB_IDLE = "border-transparent text-muted hover:text-ink";

/** The quotations list, or the price comparison when the address asks for it. */
export default async function QuotationsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const { currency, timezone } = organization;
  const base = dashboardPath(role, "quotations");
  const canEdit = canEditQuotations(role);
  const comparing = [searchParams.view].flat()[0] === "compare";
  const options = await serverFetch<QuotationOptions>("/api/quotations/options");

  return (
    <>
      <DashboardPageHeader title="Quotations" description="Prices your suppliers have offered, side by side.">
        {canEdit && <NewQuotation currency={currency} today={todayIn(timezone)} base={base} />}
      </DashboardPageHeader>

      <nav aria-label="Views" className="mt-4 flex gap-1 border-b border-line text-sm">
        <Link href={base} aria-current={comparing ? undefined : "page"} className={`${TAB} ${comparing ? TAB_IDLE : TAB_ACTIVE}`}>
          All quotations
        </Link>
        <Link href={`${base}?view=compare`} aria-current={comparing ? "page" : undefined} className={`${TAB} ${comparing ? TAB_ACTIVE : TAB_IDLE}`}>
          Compare prices
        </Link>
      </nav>

      {comparing ? (
        <ComparePrices base={base} currency={currency} timezone={timezone} options={options} searchParams={searchParams} />
      ) : (
        <QuotationTable base={base} canEdit={canEdit} timezone={timezone} options={options} searchParams={searchParams} />
      )}
    </>
  );
}

async function ComparePrices({ base, currency, timezone, options, searchParams }: { base: string; currency: string; timezone: string; options: QuotationOptions; searchParams: SearchParams }) {
  const productId = [searchParams.product].flat()[0] ?? "";
  const comparison = productId ? await serverFetch<QuotationComparison>(`/api/quotations/compare?product=${encodeURIComponent(productId)}`) : null;

  return <QuotationCompare dateFormat={(await organizationDates(timezone)).dateFormat} base={base} currency={currency} products={options.products} comparison={comparison} />;
}

async function QuotationTable({ base, canEdit, timezone, options, searchParams }: { base: string; canEdit: boolean; timezone: string; options: QuotationOptions; searchParams: SearchParams }) {
  const { day } = await organizationDates(timezone);
  const filter = readFilter(QUOTATION_FILTER, searchParams);
  const { quotations, total, page, pages } = await serverFetch<QuotationList>(`/api/quotations${listQuery(filter)}`);
  const isFiltered = Boolean(filter.q || filter.status || filter.supplier);
  const suppliers = [{ value: "all", label: "All suppliers" }, ...options.suppliers.map(({ id, name }) => ({ value: id, label: name }))];

  return (
    <section aria-label="Quotation list" className="mt-6 flex flex-1 flex-col">
      <ListFilters
        filter={filter}
        label="Search quotations"
        placeholder="Search supplier or quotation number"
        selects={[
          { name: "status", label: "Status", options: STATUSES },
          { name: "supplier", label: "Supplier", options: suppliers },
        ]}
      />

      {quotations.length === 0 ? (
        <EmptyList
          icon={Scale}
          title={isFiltered ? "No quotations match" : "No quotations yet"}
          text={isFiltered ? "Try another word, or clear the filters." : canEdit ? "Use “New quotation” to record a price a supplier has offered." : "Quotations appear here once your team records them."}
        >
          {isFiltered && <ClearFilters href={base} />}
        </EmptyList>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <SortHeader label="Quotation" column="number" filter={filter} base={base} />
              <SortHeader label="Supplier" column="supplier" filter={filter} base={base} className="max-md:hidden" />
              <SortHeader label="Valid until" column="validUntil" filter={filter} base={base} className="max-md:hidden" />
              <th scope="col" className={`${CELL} font-semibold`}>
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {quotations.map((quotation) => {
              const status = QUOTATION_STATUS[quotation.status];
              return (
                <tr key={quotation.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <Link href={`${base}/${quotation.id}`} className="font-bold whitespace-nowrap hover:text-green hover:underline">
                      {quotationCode(quotation.number)}
                    </Link>
                    <p className="text-muted">
                      {quotation.lines} {quotation.lines === 1 ? "product" : "products"}
                    </p>
                    <p className="wrap-anywhere md:hidden">{quotation.supplier}</p>
                  </td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>{quotation.supplier}</td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>
                    {quotation.validUntil ? day(quotation.validUntil) : <span className="text-muted">Not set</span>}
                    {quotation.status === "OPEN" && quotation.expired && <p className="text-danger">Expired</p>}
                  </td>
                  <td className={CELL}>
                    <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <ListFooter total={total} page={page} pages={pages} noun="quotation" filter={filter} base={base} />
    </section>
  );
}
