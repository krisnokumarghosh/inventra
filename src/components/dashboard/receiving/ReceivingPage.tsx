import Link from "next/link";
import { PackageCheck } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { ORDER_STATUS, orderCode } from "@/lib/purchase-order";
import { RECEIVING_FILTER, canReceive, type ReceivingList } from "@/lib/receiving";
import { formatDay } from "@/lib/stock";

const VIEWS = [
  { value: "waiting", label: "Waiting to arrive" },
  { value: "received", label: "Received deliveries" },
];

export default async function ReceivingPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(RECEIVING_FILTER, searchParams);
  const { rows, total, page, pages } = await serverFetch<ReceivingList>(`/api/receiving${listQuery(filter)}`);

  const received = filter.view === "received";
  const base = dashboardPath(role, "receiving");
  const view = received ? `${base}?view=received` : base;
  const day = (value: string) =>
    received ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: organization.timezone }).format(new Date(value)) : formatDay(value);

  return (
    <>
      <DashboardPageHeader title="Receiving" description="Deliveries coming in from suppliers." />

      <section aria-label="Delivery list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search deliveries" placeholder="Search supplier or number" selects={[{ name: "view", label: "Show", options: VIEWS }]} />

        {rows.length === 0 ? (
          <EmptyList
            icon={PackageCheck}
            title={filter.q ? "Nothing matches" : received ? "No deliveries yet" : "Nothing is on the way"}
            text={filter.q ? "Try another word, or clear the search." : received ? "Deliveries appear here once they are received." : "Orders show up here once they are marked as ordered."}
          >
            {filter.q && <ClearFilters href={view} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  {received ? "Delivery" : "Order"}
                </th>
                <SortHeader label="Supplier" column="supplier" filter={filter} base={base} />
                <SortHeader label={received ? "Received" : "Expected"} column="date" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  {received ? "Warehouse" : "Status"}
                </th>
                <th scope="col" className={CELL}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={`${CELL} whitespace-nowrap`}>
                    <strong>{row.code}</strong>
                    <p className="text-muted">{received ? orderCode(row.orderNumber) : `${row.detail} ${row.detail === "1" ? "product" : "products"}`}</p>
                  </td>
                  <td className={`${CELL} wrap-anywhere`}>{row.supplier}</td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{row.date ? day(row.date) : <span className="text-muted">Not set</span>}</td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>
                    {received ? row.detail : <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${ORDER_STATUS[row.status].className}`}>{ORDER_STATUS[row.status].label}</span>}
                  </td>
                  <td className={`${CELL} text-right whitespace-nowrap`}>
                    <Link href={`${base}/${row.orderId}`} className="font-bold text-green underline">
                      {!received && canReceive(role) ? "Receive" : "View"}
                      <span className="sr-only"> {row.code}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun={received ? "delivery" : "order"} filter={filter} base={base} />
      </section>
    </>
  );
}
