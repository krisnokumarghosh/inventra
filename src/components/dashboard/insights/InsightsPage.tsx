import Link from "next/link";
import { TrendingUp } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters, { type FilterSelect } from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { INSIGHT_FILTER, INSIGHT_TABS, TAB_INFO, canSeeActivity, type ColumnKind, type InsightResult, type InsightRow } from "@/lib/insights";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass } from "@/lib/styles";

/** Stock movement, age, demand, risk, cost, suppliers and, for owners and admins, what people did. Read only. */
export default async function InsightsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(INSIGHT_FILTER, searchParams);
  const tabs = INSIGHT_TABS.filter((value) => value !== "activity" || canSeeActivity(role));
  const tab = tabs.find((value) => value === filter.tab) ?? "movement";
  filter.tab = tab === "movement" ? "" : tab;
  const info = TAB_INFO[tab];

  const query = listQuery({ ...filter, tab });
  const { day } = await organizationDates(organization.timezone);
  const { columns, rows, totals, warning, total, page, pages } = await serverFetch<InsightResult>(`/api/insights${query}`);

  const base = dashboardPath(role, "insights");
  const filtered = Boolean(filter.q || filter.show);
  const selects: FilterSelect[] = [
    ...(info.days ? [{ name: "days", label: "Period", options: info.days }] : []),
    ...(info.show ? [{ name: "show", label: "Show", options: info.show }] : []),
  ];
  const show = (value: InsightRow[string], kind: ColumnKind) => {
    if (value === null || value === "") return <span className="text-muted">—</span>;
    if (kind === "money") return formatMoney(value, organization.currency);
    if (kind === "number") return formatQuantity(String(value));
    if (kind === "percent") return `${value}%`;
    if (kind === "date") return day(String(value));
    return value;
  };
  const isNumber = (kind: ColumnKind) => kind === "number" || kind === "money" || kind === "percent";
  // The SKU sits under the product's name, so it has no column of its own.
  const shown = columns.filter((column) => column.key !== "sku");

  return (
    <>
      <DashboardPageHeader title="Insights" description="Which stock moves, which sits, and what it costs you.">
        <a href={`/api/insights${listQuery({ ...filter, tab, page: "", format: "csv" })}`} download className={`${compactButtonClass.outline} inline-flex items-center`}>
          Download CSV
        </a>
      </DashboardPageHeader>

      <nav aria-label="Insight" className="mt-6 flex flex-wrap gap-2">
        {tabs.map((value) => (
          <Link
            key={value}
            href={base + listQuery({ tab: value === "movement" ? "" : value })}
            aria-current={value === tab ? "page" : undefined}
            className={`inline-flex h-9 items-center rounded-lg px-3 text-sm font-bold transition-colors duration-300 ${value === tab ? "bg-yellow text-ink" : "border border-line hover:bg-mist"}`}
          >
            {TAB_INFO[value].label}
          </Link>
        ))}
      </nav>

      {warning && (
        <p role="note" className="mt-4 rounded-lg bg-yellow-100 px-4 py-3 text-sm text-ink">
          {warning}
        </p>
      )}

      {totals.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-4">
          {totals.map(({ label, value, kind }) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="type-large font-bold tabular-nums">{show(value, kind)}</dd>
            </div>
          ))}
        </dl>
      )}

      <section aria-label={info.label} className="mt-4 flex flex-1 flex-col">
        {/* Keyed, so the search box starts clean on each tab. */}
        <ListFilters key={tab} filter={filter} label={`Search ${info.label}`} placeholder={tab === "suppliers" ? "Search supplier" : tab === "activity" ? "Search name or email" : "Search name or SKU"} selects={selects} />

        {rows.length === 0 ? (
          <EmptyList icon={TrendingUp} title={filtered ? "Nothing matches" : "Nothing to show"} text={filtered ? "Try another word, or clear the filters." : info.empty}>
            {filtered && <ClearFilters href={base + listQuery({ tab: filter.tab, days: filter.days })} />}
          </EmptyList>
        ) : (
          // Wide tables scroll sideways on a phone rather than hiding columns.
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{info.label}</caption>
              <thead className="border-b border-line text-muted">
                <tr>
                  {shown.map((column) => (
                    <SortHeader key={column.key} label={column.label} column={column.key} filter={filter} base={base} className={isNumber(column.kind) ? "text-right" : ""} />
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.id}>
                    {shown.map((column) =>
                      column.key === "name" ? (
                        <td key={column.key} className={`${CELL} min-w-40`}>
                          <p className="font-bold wrap-anywhere">{row.name}</p>
                          {row.sku && <p className="text-muted wrap-anywhere">{row.unit ? `${row.sku} · ${row.unit}` : row.sku}</p>}
                        </td>
                      ) : (
                        <td key={column.key} className={`${CELL} ${isNumber(column.kind) ? "text-right tabular-nums" : ""} ${column.kind === "text" ? "" : "whitespace-nowrap"}`}>
                          {show(row[column.key], column.kind)}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ListFooter total={total} page={page} pages={pages} noun={info.noun} filter={filter} base={base} />
      </section>

      <details className="mt-6 text-sm">
        <summary className="cursor-pointer font-bold">How this is worked out</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          {info.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </details>
    </>
  );
}
