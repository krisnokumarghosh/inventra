import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { NewSalesOrder } from "@/components/dashboard/sales-orders/SalesOrderActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { formatDay } from "@/lib/date";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney } from "@/lib/product";
import { SALES_FILTER, SALES_STATUS, canEditSalesOrders, salesCode, type SalesOrderList } from "@/lib/sales-order";
import type { DisplaySettings } from "@/lib/settings";
import { todayIn } from "@/lib/stock";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(SALES_STATUS).map(([value, { label }]) => ({ value, label }))];

export default async function SalesOrdersPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(SALES_FILTER, searchParams);
  const [{ orders, total, page, pages }, { dateFormat, taxRate }] = await Promise.all([serverFetch<SalesOrderList>(`/api/sales-orders${listQuery(filter)}`), serverFetch<DisplaySettings>("/api/settings/display")]);

  const base = dashboardPath(role, "sales-orders");
  const canEdit = canEditSalesOrders(role);
  const filtered = Boolean(filter.q || filter.status);

  return (
    <>
      <DashboardPageHeader title="Sales orders" description={`Orders from your customers.${Number(taxRate) > 0 ? " Totals in the list are before tax." : ""}`}>
        {canEdit && <NewSalesOrder currency={organization.currency} today={todayIn(organization.timezone)} base={base} />}
      </DashboardPageHeader>

      <section aria-label="Order list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search orders" placeholder="Search customer or number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {orders.length === 0 ? (
          <EmptyList
            icon={ShoppingCart}
            title={filtered ? "No order matches" : "No sales orders yet"}
            text={filtered ? "Try another word, or clear the filters." : canEdit ? "Use “New order” to record what a customer wants." : "Orders appear here once your team enters them."}
          >
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Order" column="number" filter={filter} base={base} />
                <SortHeader label="Customer" column="customer" filter={filter} base={base} />
                <SortHeader label="Needed by" column="due" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Total
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => {
                const status = SALES_STATUS[order.status];
                return (
                  <tr key={order.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} whitespace-nowrap`}>
                      <Link href={`${base}/${order.id}`} className="font-bold text-green underline">
                        {salesCode(order.number)}
                      </Link>
                    </td>
                    <td className={`${CELL} wrap-anywhere`}>{order.customer}</td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{order.dueDate ? formatDay(order.dueDate, dateFormat) : <span className="text-muted">Not set</span>}</td>
                    <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(order.total, organization.currency)}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                      {order.backorder && <span className="mt-1 block font-bold text-danger">Backorder</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="order" filter={filter} base={base} />
      </section>
    </>
  );
}
