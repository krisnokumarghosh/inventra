import Link from "next/link";
import { ArrowDown, ArrowUp, History } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import AuditDateFilter from "@/components/dashboard/audit/AuditDateFilter";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { AUDIT_ENTITIES, AUDIT_FILTER, AUDIT_RESULTS, type AuditList } from "@/lib/audit";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";

const AREAS = [{ value: "all", label: "All areas" }, ...Object.entries(AUDIT_ENTITIES).map(([value, label]) => ({ value, label }))];
const RESULTS = [{ value: "all", label: "All results" }, ...Object.entries(AUDIT_RESULTS).map(([value, label]) => ({ value, label }))];

/** Shown in the organization's time zone, so every member reads the same time. */
const formatWhen = (iso: string, timeZone: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(iso));

export default async function AuditPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(AUDIT_FILTER, searchParams);
  const { entries, total, page, pages } = await serverFetch<AuditList>(`/api/audit${listQuery(filter)}`);

  const { timezone } = organization;
  const base = dashboardPath(role, "audit");
  const newestFirst = filter.dir !== "asc";
  const dateHref = base + listQuery({ ...filter, dir: newestFirst ? "asc" : "desc", page: "" });
  const isFiltered = Boolean(filter.q || filter.entity || filter.result || filter.from || filter.to);
  const SortIcon = newestFirst ? ArrowDown : ArrowUp;

  return (
    <>
      <DashboardPageHeader title="Audit history" description="Who changed what, and when. Entries cannot be edited or deleted.">
        <p className="text-sm text-muted">Times are in {timezone}.</p>
      </DashboardPageHeader>

      <section aria-label="Audit entries" className="mt-6 flex flex-1 flex-col gap-3">
        <ListFilters
          filter={filter}
          label="Search audit entries"
          placeholder="Search action or person"
          selects={[
            { name: "entity", label: "Area", options: AREAS },
            { name: "result", label: "Result", options: RESULTS },
          ]}
        />
        <AuditDateFilter filter={filter} />

        {entries.length === 0 ? (
          <EmptyList
            icon={History}
            title={isFiltered ? "No entries match" : "No activity yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Changes made by your team will appear here."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-1 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" aria-sort={newestFirst ? "descending" : "ascending"} className={`${CELL} font-semibold`}>
                  <Link href={dateHref} className="group/sort inline-flex items-center gap-1 align-middle hover:text-ink">
                    When
                    <SortIcon aria-hidden="true" className="size-3.5" />
                  </Link>
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Who
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  What
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Area
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Result
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {entries.map((entry) => (
                <tr key={entry.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={`${CELL} whitespace-nowrap`}>
                    <time dateTime={entry.createdAt}>{formatWhen(entry.createdAt, timezone)}</time>
                  </td>
                  <td className={`${CELL} wrap-anywhere`}>
                    <p className="font-bold">{entry.user.name}</p>
                    <p className="text-muted">{entry.user.email}</p>
                  </td>
                  <td className={`${CELL} wrap-anywhere`}>{entry.summary}</td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>{AUDIT_ENTITIES[entry.entity as keyof typeof AUDIT_ENTITIES] ?? entry.entity}</td>
                  <td className={CELL}>
                    {entry.success ? (
                      <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 font-bold text-green">Succeeded</span>
                    ) : (
                      <span className="inline-block rounded-full bg-danger-100 px-2 py-0.5 font-bold text-danger">Refused</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="entry" filter={filter} base={base} />
      </section>
    </>
  );
}
