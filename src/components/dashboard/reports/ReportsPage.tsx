import Link from "next/link";
import { ChartColumn } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import PrintOnLoad from "@/components/dashboard/reports/PrintOnLoad";
import ReportTable from "@/components/dashboard/reports/ReportTables";
import { EmptyList, ListFooter } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { EXPORT_LIMIT, REPORT_FILTER, REPORT_KINDS, REPORT_LABELS, defaultRange, readRange, type ReportKind, type ReportResult } from "@/lib/report";
import { todayIn } from "@/lib/stock";
import { compactButtonClass } from "@/lib/styles";

const EMPTY: Record<ReportKind, string> = {
  stock: "Nothing is in stock yet. Stock appears here once you enter opening stock or receive a delivery.",
  "purchase-orders": "No purchase orders were created in these dates. Try a wider range.",
  "sales-orders": "No sales orders were created in these dates. Try a wider range.",
};

/** Stock, purchase orders and sales orders. Printing has its own tab that shows every row and opens the print dialog. */
export default async function ReportsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const { currency, timezone } = organization;
  const filter = readFilter(REPORT_FILTER, searchParams);
  const kind: ReportKind = REPORT_KINDS.find((value) => value === filter.type) ?? "stock";
  const dated = kind !== "stock";
  const printing = filter.view === "print";
  const today = todayIn(timezone);
  const { day } = await organizationDates(timezone);
  const base = dashboardPath(role, "reports");

  const range = readRange(filter.from || null, filter.to || null, today);
  const dateError = dated && "error" in range ? range.error : null;
  const dates = "error" in range ? defaultRange(today) : range;
  const period = dated ? { from: dates.from, to: dates.to } : { from: "", to: "" };

  let result: ReportResult | null = null;
  let failed = false;
  if (!dateError) {
    try {
      result = await serverFetch<ReportResult>(`/api/reports${listQuery({ type: kind, ...period, page: filter.page, all: printing ? "1" : "" })}`);
    } catch {
      failed = true;
    }
  }

  const csvHref = `/api/reports${listQuery({ type: kind, ...period, format: "csv" })}`;
  const printHref = `${base}${listQuery({ type: kind, ...period, view: "print" })}`;
  const emptyTitle = dated ? "Nothing in these dates" : "Nothing in stock";

  return (
    <>
      {printing && (
        <>
          <PrintOnLoad />
          {/* The shell's sidebar is not part of the report, so it is left out of the printed page. */}
          <style>{"@media print { #sidebar { display: none !important; } }"}</style>
        </>
      )}

      <DashboardPageHeader title={printing ? REPORT_LABELS[kind] : "Reports"} description={printing ? `Printed from Inventra${dated ? `, ${period.from} to ${period.to}` : ""}.` : "Stock, purchase orders and sales orders."}>
        {printing ? (
          <Link href={base + listQuery({ type: kind, ...period })} className={`${compactButtonClass.plain} inline-flex items-center print:hidden`}>
            Back to reports
          </Link>
        ) : (
          result && (
            <div className="flex flex-wrap gap-2">
              <a href={csvHref} download className={`${compactButtonClass.outline} inline-flex items-center`}>
                Download CSV
              </a>
              <a href={printHref} target="_blank" rel="noopener" className={`${compactButtonClass.main} inline-flex items-center`}>
                Print / save as PDF
              </a>
            </div>
          )
        )}
      </DashboardPageHeader>

      {!printing && (
        <nav aria-label="Report type" className="mt-6 flex flex-wrap gap-2">
          {REPORT_KINDS.map((value) => (
            <Link
              key={value}
              href={base + listQuery({ type: value })}
              aria-current={value === kind ? "page" : undefined}
              className={`inline-flex h-9 items-center rounded-lg px-3 text-sm font-bold transition-colors duration-300 ${value === kind ? "bg-yellow text-on-accent" : "border border-line bg-surface hover:bg-mist"}`}
            >
              {REPORT_LABELS[value]}
            </Link>
          ))}
        </nav>
      )}

      {dated && !printing && (
        // Keyed, so the boxes are new for each report and date range. Otherwise an unsent date stays in them.
        <form key={`${kind}:${dates.from}:${dates.to}`} method="get" action={base} aria-label="Date range" className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="type" value={kind} />
          <div>
            <label htmlFor="from" className="block text-sm font-bold">
              From
            </label>
            <input id="from" name="from" type="date" defaultValue={dates.from} min="2000-01-01" max="2099-12-31" required className="mt-1.5 h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink" />
          </div>
          <div>
            <label htmlFor="to" className="block text-sm font-bold">
              To
            </label>
            <input id="to" name="to" type="date" defaultValue={dates.to} min="2000-01-01" max="2099-12-31" required className="mt-1.5 h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink" />
          </div>
          <button type="submit" className={compactButtonClass.main}>
            Show report
          </button>
        </form>
      )}

      {dateError ? (
        <p role="alert" className="mt-6 text-sm text-danger">
          {dateError}
        </p>
      ) : failed ? (
        <div role="alert" className="mt-6 rounded-xl border border-line p-6 text-center">
          <p className="font-bold">We could not load this report.</p>
          <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
          <Link href={base + listQuery({ type: kind, ...period })} className={`${compactButtonClass.outline} mt-4 inline-flex items-center`}>
            Try again
          </Link>
        </div>
      ) : (
        result && (
          <section aria-label={REPORT_LABELS[kind]} className="mt-6 flex flex-1 flex-col">
            {printing && dated && <p className="mb-4 text-sm">Orders created from {period.from} to {period.to}.</p>}

            {result.capped && (
              <p role="note" className="mb-4 rounded-lg bg-yellow-100 px-4 py-3 text-sm text-ink print:border print:border-black print:bg-transparent">
                This report has {result.total.toLocaleString("en")} rows. Downloads and print show the first {EXPORT_LIMIT.toLocaleString("en")} only. The table on screen shows all of them, page by page.
              </p>
            )}

            {result.total === 0 ? (
              <EmptyList icon={ChartColumn} title={emptyTitle} text={EMPTY[kind]} />
            ) : (
              <>
                <ReportTable result={result} currency={currency} day={day} />
                {printing ? (
                  <p className="mt-4 text-sm">
                    {result.rows.length} of {result.total.toLocaleString("en")} {result.total === 1 ? "row" : "rows"}
                  </p>
                ) : (
                  <ListFooter total={result.total} page={result.page} pages={result.pages} noun="row" filter={{ type: kind, ...period }} base={base} />
                )}
              </>
            )}
          </section>
        )
      )}
    </>
  );
}
