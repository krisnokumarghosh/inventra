import Link from "next/link";
import { Truck } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import PackButton from "@/components/dashboard/dispatch/PackButton";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { DISPATCH_FILTER, DISPATCH_STATUS, canDispatch, dispatchCode, type DispatchList } from "@/lib/dispatch";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { salesCode } from "@/lib/sales-order";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(DISPATCH_STATUS).map(([value, { label }]) => ({ value, label }))];

export default async function DispatchPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const { day, dateFormat } = await organizationDates(organization.timezone);
  const filter = readFilter(DISPATCH_FILTER, searchParams);
  const { ready, dispatches, total, page, pages } = await serverFetch<DispatchList>(`/api/dispatches${listQuery(filter)}`);

  const base = dashboardPath(role, "dispatch");
  const canEdit = canDispatch(role);
  const filtered = Boolean(filter.q || filter.status);

  return (
    <>
      <DashboardPageHeader title="Dispatch" description="Orders to pick, pack and send." />

      {ready.length > 0 && (
        <section className="mt-6 text-sm">
          <h2 className="font-bold">Waiting to be packed ({ready.length})</h2>
          <ul className="mt-2 max-h-80 scrollbar-thin divide-y divide-line overflow-y-auto border-y border-line">
            {ready.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-40 flex-1">
                  <p className="font-bold wrap-anywhere">
                    {salesCode(order.number)} · {order.customer}
                  </p>
                  <p className="text-muted">
                    {order.warehouse} · {order.lines.length} {order.lines.length === 1 ? "line" : "lines"}
                    {order.dueDate && ` · needed by ${day(order.dueDate)}`}
                  </p>
                </div>
                {canEdit && <PackButton order={order} base={base} dateFormat={dateFormat} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Dispatch list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search dispatches" placeholder="Search customer or number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {dispatches.length === 0 ? (
          <EmptyList
            icon={Truck}
            title={filtered ? "No dispatch matches" : "Nothing packed yet"}
            text={filtered ? "Try another word, or clear the filters." : "Confirmed sales orders with held stock appear above, ready to pack."}
          >
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Dispatch" column="number" filter={filter} base={base} />
                <SortHeader label="Customer" column="customer" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Warehouse
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {dispatches.map((row) => {
                const status = DISPATCH_STATUS[row.status];
                return (
                  <tr key={row.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} whitespace-nowrap`}>
                      <Link href={`${base}/${row.id}`} className="font-bold text-green underline">
                        {dispatchCode(row.number)}
                      </Link>
                      <p className="text-muted">{salesCode(row.orderNumber)}</p>
                    </td>
                    <td className={`${CELL} wrap-anywhere`}>{row.customer}</td>
                    <td className={`${CELL} wrap-anywhere max-md:hidden`}>{row.warehouse}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="parcel" filter={filter} base={base} />
      </section>
    </>
  );
}
