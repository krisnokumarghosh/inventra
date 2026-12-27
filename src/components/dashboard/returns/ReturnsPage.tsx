import Link from "next/link";
import { Undo2 } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import NewReturn from "@/components/dashboard/returns/NewReturn";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { orderCode } from "@/lib/purchase-order";
import { RETURN_FILTER, RETURN_KINDS, RETURN_STATUS, canCreateReturn, kindsFor, returnCode, type ReturnList, type ReturnableOrder } from "@/lib/return";
import { salesCode } from "@/lib/sales-order";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(RETURN_STATUS).map(([value, { label }]) => ({ value, label }))];

export default async function ReturnsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(RETURN_FILTER, searchParams);
  const kinds = kindsFor(role);
  const { kind, items, total, page, pages } = await serverFetch<ReturnList>(`/api/returns${listQuery(filter)}`);

  const base = dashboardPath(role, "returns");
  const canCreate = canCreateReturn(kind, role);
  const options = canCreate ? await serverFetch<ReturnableOrder[]>(`/api/returns/options?kind=${kind}`) : [];
  const { party, order, description } = RETURN_KINDS[kind];
  const filtered = Boolean(filter.q || filter.status);
  const orderOf = kind === "sales" ? salesCode : orderCode;
  const { dayOf } = await organizationDates(organization.timezone);

  return (
    <>
      <DashboardPageHeader title="Returns" description={description}>
        {canCreate && <NewReturn key={kind} kind={kind} orders={options} base={base} />}
      </DashboardPageHeader>

      {kinds.length > 1 && (
        <nav aria-label="Kind of return" className="mt-4 flex gap-2 text-sm font-bold">
          {kinds.map((value) => (
            <Link
              key={value}
              href={base + listQuery({ view: value })}
              aria-current={value === kind ? "page" : undefined}
              className={`rounded-full px-4 py-2 transition-colors duration-300 ${value === kind ? "bg-yellow text-ink" : "bg-mist text-ink hover:bg-line"}`}
            >
              {RETURN_KINDS[value].label}
            </Link>
          ))}
        </nav>
      )}

      <section aria-label="Return list" className="mt-4 flex flex-1 flex-col">
        <ListFilters
          key={kind}
          filter={filter}
          label="Search returns"
          placeholder={`Search ${party.toLowerCase()} or number`}
          selects={kind === "sales" ? [{ name: "status", label: "Status", options: STATUSES }] : []}
        />

        {items.length === 0 ? (
          <EmptyList
            icon={Undo2}
            title={filtered ? "No return matches" : "No returns yet"}
            text={
              filtered
                ? "Try another word, or clear the filters."
                : kind === "sales"
                  ? "Ask for a return against goods you have sent. Stock changes after the inspection."
                  : "Send received goods back against their purchase order."
            }
          >
            {filtered && <ClearFilters href={base + listQuery({ view: filter.view })} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Return" column="number" filter={filter} base={base} />
                <SortHeader label={party} column="party" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Recorded
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((row) => {
                const status = kind === "sales" ? RETURN_STATUS[row.status] : { label: "Sent back", className: "bg-green-100 text-green" };
                return (
                  <tr key={row.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} whitespace-nowrap`}>
                      <Link href={`${base}/${row.id}`} className="font-bold text-green underline">
                        {returnCode(kind, row.number)}
                      </Link>
                      <p className="text-muted">
                        <span className="sr-only">{order} </span>
                        {orderOf(row.orderNumber)}
                      </p>
                    </td>
                    <td className={`${CELL} wrap-anywhere`}>
                      {row.party}
                      <p className="text-muted">
                        {row.lines} {row.lines === 1 ? "line" : "lines"}
                      </p>
                    </td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{dayOf(row.createdAt)}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="return" filter={filter} base={base} />
      </section>
    </>
  );
}
