import { History } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter } from "@/components/dashboard/list/ListPieces";
import { serverFetch } from "@/lib/core/server";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { PLATFORM_AUDIT_FILTER, type PlatformAuditList } from "@/lib/super-admin/audit";

const BASE = "/super-admin/audit";

/** One clock for every organization, so entries can be compared. */
const formatWhen = (iso: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

export default async function PlatformAuditPage({ searchParams }: { searchParams: SearchParams }) {
  const filter = readFilter(PLATFORM_AUDIT_FILTER, searchParams);
  const { entries, total, page, pages } = await serverFetch<PlatformAuditList>(`/api/super-admin/audit${listQuery(filter)}`);

  return (
    <>
      <DashboardPageHeader title="Audit history" description="What Super Admins have done, in every organization. Entries cannot be edited or deleted.">
        <p className="text-sm text-muted">Times are in UTC.</p>
      </DashboardPageHeader>

      <section aria-label="Audit entries" className="mt-6 flex flex-1 flex-col gap-3">
        <ListFilters filter={filter} label="Search audit entries" placeholder="Search action, person or organization" selects={[]} />

        {entries.length === 0 ? (
          <EmptyList
            icon={History}
            title={filter.q ? "No entries match" : "No activity yet"}
            text={filter.q ? "Try another word, or clear the search." : "Changes made by Super Admins will appear here."}
          >
            {filter.q && <ClearFilters href={BASE} />}
          </EmptyList>
        ) : (
          <div className="mt-1 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className={`${CELL} font-semibold`}>When</th>
                  <th scope="col" className={`${CELL} font-semibold`}>Who</th>
                  <th scope="col" className={`${CELL} font-semibold`}>Organization</th>
                  <th scope="col" className={`${CELL} font-semibold`}>What</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {entries.map((entry) => (
                  <tr key={entry.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} whitespace-nowrap`}>
                      <time dateTime={entry.createdAt}>{formatWhen(entry.createdAt)}</time>
                    </td>
                    <td className={`${CELL} min-w-40 wrap-anywhere`}>
                      <p className="font-bold">{entry.user.name}</p>
                      <p className="text-muted">{entry.user.email}</p>
                    </td>
                    <td className={`${CELL} min-w-32 wrap-anywhere`}>{entry.organization?.name ?? "—"}</td>
                    <td className={`${CELL} min-w-48 wrap-anywhere`}>
                      {entry.summary}
                      {!entry.success && <span className="ml-2 inline-block rounded-full bg-danger-100 px-2 py-0.5 font-bold text-danger">Refused</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="entry" filter={filter} base={BASE} />
      </section>
    </>
  );
}
