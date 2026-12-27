import Link from "next/link";
import { ListChecks } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import StartCount from "@/components/dashboard/counts/StartCount";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { COUNT_FILTER, COUNT_STATUS_LABELS, canCountStock, countCode, type CountList } from "@/lib/count";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import type { StockOptions } from "@/lib/stock";

const STATUS_OPTIONS = [{ value: "all", label: "All counts" }, ...Object.entries(COUNT_STATUS_LABELS).map(([value, label]) => ({ value, label }))];

export default async function CountsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(COUNT_FILTER, searchParams);
  const [{ counts, total, page, pages }, { warehouses }] = await Promise.all([
    serverFetch<CountList>(`/api/counts${listQuery(filter)}`),
    serverFetch<StockOptions>("/api/stock/options"),
  ]);

  const base = dashboardPath(role, "counts");
  const isFiltered = Boolean(filter.q || filter.status || filter.warehouse);
  const { moment } = await organizationDates(organization.timezone);

  return (
    <>
      <DashboardPageHeader title="Cycle counts" description="Count what is really on the shelves. An owner or admin approves the differences.">
        {canCountStock(role) && <StartCount warehouses={warehouses} base={base} />}
      </DashboardPageHeader>

      <section aria-label="Count list" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search counts"
          placeholder="Search number or warehouse"
          selects={[
            { name: "status", label: "Status", options: STATUS_OPTIONS },
            { name: "warehouse", label: "Warehouse", options: [{ value: "all", label: "All warehouses" }, ...warehouses.map(({ id, name }) => ({ value: id, label: name }))] },
          ]}
        />

        {counts.length === 0 ? (
          <EmptyList
            icon={ListChecks}
            title={isFiltered ? "Nothing matches" : "No counts yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Start a count to check a warehouse against what the system says."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Count
                </th>
                <SortHeader label="Started" column="date" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                  Lines
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {counts.map(({ id, number, status, warehouse, createdBy, createdAt, lines }) => (
                <tr key={id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <Link href={`${base}/${id}`} className="font-bold hover:text-green hover:underline">
                      {countCode(number)}
                    </Link>
                    <p className="wrap-anywhere text-muted">{warehouse}</p>
                  </td>
                  <td className={`${CELL} max-md:hidden`}>
                    <time dateTime={createdAt}>{moment(createdAt)}</time>
                    <p className="wrap-anywhere text-muted">{createdBy}</p>
                  </td>
                  <td className={`${CELL} text-right tabular-nums max-md:hidden`}>{lines}</td>
                  <td className={`${CELL} text-right font-bold`}>{COUNT_STATUS_LABELS[status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="count" filter={filter} base={base} />
      </section>
    </>
  );
}
