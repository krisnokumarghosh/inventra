import Link from "next/link";
import { Lock } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { formatDay } from "@/lib/date";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { unitOf } from "@/lib/product";
import { RESERVATION_FILTER, salesCode, type ReservationList } from "@/lib/sales-order";
import type { DisplaySettings } from "@/lib/settings";
import { formatQuantity } from "@/lib/stock";

export default async function ReservationsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  await requireRole(role);
  const filter = readFilter(RESERVATION_FILTER, searchParams);
  const [{ reservations, total, page, pages }, { dateFormat }] = await Promise.all([serverFetch<ReservationList>(`/api/reservations${listQuery(filter)}`), serverFetch<DisplaySettings>("/api/settings/display")]);

  const base = dashboardPath(role, "reservations");

  return (
    <>
      <DashboardPageHeader title="Reservations" description="Stock held for an order." />

      <section aria-label="Held stock" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search reservations" placeholder="Search product, customer or number" selects={[]} />

        {reservations.length === 0 ? (
          <EmptyList
            icon={Lock}
            title={filter.q ? "Nothing matches" : "Nothing is held"}
            text={filter.q ? "Try another word, or clear the search." : "Stock shows up here when a sales order is confirmed."}
          >
            {filter.q && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="product" filter={filter} base={base} />
                <SortHeader label="Order" column="order" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Warehouse
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Held
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {reservations.map((row) => (
                <tr key={row.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">{row.product}</p>
                    {row.batchNumber && (
                      <p className={row.expired ? "font-bold text-danger" : "text-muted"}>
                        Batch {row.batchNumber}
                        {row.expiryDate && `, ${row.expired ? "expired" : "expires"} ${formatDay(row.expiryDate, dateFormat)}`}
                      </p>
                    )}
                  </td>
                  <td className={CELL}>
                    <Link href={`${dashboardPath(role, "sales-orders")}/${row.orderId}`} className="font-bold text-green underline">
                      {salesCode(row.number)}
                    </Link>
                    <p className="wrap-anywhere text-muted">{row.customer}</p>
                  </td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>{row.warehouse}</td>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                    <strong>{formatQuantity(row.quantity)}</strong> {unitOf(row.unit).note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="reservation" filter={filter} base={base} />
      </section>
    </>
  );
}
