import { ChartColumn } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { serverFetch } from "@/lib/core/server";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { PLAN_LABELS } from "@/lib/organization";
import { USAGE_COLUMNS, USAGE_FILTER, type UsageList } from "@/lib/super-admin/usage";

const BASE = "/super-admin/usage";

export default async function UsagePage({ searchParams }: { searchParams: SearchParams }) {
  const filter = readFilter(USAGE_FILTER, searchParams);
  const { organizations, totals, total, page, pages } = await serverFetch<UsageList>(`/api/super-admin/usage${listQuery(filter)}`);

  return (
    <>
      <DashboardPageHeader title="Usage" description="How many records each organization holds, including disabled members and archived items.">
        <a href="/api/super-admin/export?report=usage" download className="rounded-lg border border-line px-3 py-1.5 text-sm font-bold hover:bg-green-50">
          Export CSV
        </a>
      </DashboardPageHeader>

      <section aria-labelledby="totals-title" className="mt-6">
        <h2 id="totals-title" className="text-sm font-bold">
          Platform totals
        </h2>
        <dl className="mt-2 grid grid-cols-5 gap-3 max-xl:grid-cols-3 max-sm:grid-cols-2">
          {USAGE_COLUMNS.map(({ key, label }) => (
            <div key={key} className="rounded-xl border border-line bg-linear-to-t from-green-50 to-white p-4 shadow-xs">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="type-h4 mt-1 font-semibold tabular-nums">{totals[key]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Usage per organization" className="mt-6 flex flex-1 flex-col gap-3">
        <ListFilters filter={filter} label="Search organizations" placeholder="Search by name" selects={[]} />

        {organizations.length === 0 ? (
          <EmptyList
            icon={ChartColumn}
            title={filter.q ? "No organizations match" : "No organizations yet"}
            text={filter.q ? "Try another name, or clear the search." : "Usage appears here once a business signs up."}
          >
            {filter.q && <ClearFilters href={BASE} />}
          </EmptyList>
        ) : (
          <div className="mt-1 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <SortHeader label="Organization" column="name" filter={filter} base={BASE} />
                  {USAGE_COLUMNS.map(({ key, label }) => (
                    <SortHeader key={key} label={label} column={key} filter={filter} base={BASE} className="text-right whitespace-nowrap" />
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {organizations.map(({ id, name, plan, status, counts }) => (
                  <tr key={id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <th scope="row" className={`${CELL} min-w-44 font-normal wrap-anywhere`}>
                      <span className="block font-bold">{name}</span>
                      <span className="text-muted">
                        {PLAN_LABELS[plan]}
                        {status === "SUSPENDED" && <span className="font-bold text-danger"> · Suspended</span>}
                      </span>
                    </th>
                    {USAGE_COLUMNS.map(({ key }) => (
                      <td key={key} className={`${CELL} text-right tabular-nums`}>
                        {counts[key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="organization" filter={filter} base={BASE} />
      </section>
    </>
  );
}
