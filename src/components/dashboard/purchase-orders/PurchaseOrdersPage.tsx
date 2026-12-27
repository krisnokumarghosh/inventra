import Link from "next/link";
import { FileText } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { NewPurchaseOrder } from "@/components/dashboard/purchase-orders/PurchaseOrderActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { formatDay } from "@/lib/date";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney } from "@/lib/product";
import { ORDER_STATUS, PURCHASE_ORDER_FILTER, canEditPurchaseOrders, orderCode, type PurchaseOrderList } from "@/lib/purchase-order";
import type { DisplaySettings } from "@/lib/settings";
import { todayIn } from "@/lib/stock";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(ORDER_STATUS).map(([value, { label }]) => ({ value, label }))];

export default async function PurchaseOrdersPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(PURCHASE_ORDER_FILTER, searchParams);
  const [{ orders, total, page, pages }, { dateFormat, taxRate }] = await Promise.all([serverFetch<PurchaseOrderList>(`/api/purchase-orders${listQuery(filter)}`), serverFetch<DisplaySettings>("/api/settings/display")]);

  const { currency, timezone } = organization;
  const canEdit = canEditPurchaseOrders(role);
  const base = dashboardPath(role, "purchase-orders");
  const isFiltered = Boolean(filter.q || filter.status);

  return (
    <>
      <DashboardPageHeader title="Purchase orders" description={`What you have ordered from your suppliers.${Number(taxRate) > 0 ? " Totals in the list are before tax." : ""}`}>
        {canEdit && <NewPurchaseOrder currency={currency} today={todayIn(timezone)} base={base} />}
      </DashboardPageHeader>

      <section aria-label="Order list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search orders" placeholder="Search supplier or order number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {orders.length === 0 ? (
          <EmptyList
            icon={FileText}
            title={isFiltered ? "No orders match" : "No orders yet"}
            text={isFiltered ? "Try another word, or clear the filters." : canEdit ? "Use “New order” to order from one of your suppliers." : "Orders appear here once your team creates them."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Order" column="number" filter={filter} base={base} />
                <SortHeader label="Supplier" column="supplier" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Expected
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
                <SortHeader label="Total" column="total" filter={filter} base={base} className="text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => {
                const status = ORDER_STATUS[order.status];
                return (
                  <tr key={order.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <Link href={`${base}/${order.id}`} className="font-bold whitespace-nowrap hover:text-green hover:underline">
                        {orderCode(order.number)}
                      </Link>
                      <p className="text-muted">
                        {order.lines} {order.lines === 1 ? "product" : "products"}
                      </p>
                      <p className="wrap-anywhere md:hidden">{order.supplier}</p>
                    </td>
                    <td className={`${CELL} wrap-anywhere max-md:hidden`}>{order.supplier}</td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{order.expectedDate ? formatDay(order.expectedDate, dateFormat) : <span className="text-muted">Not set</span>}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                    </td>
                    <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums`}>{formatMoney(order.total, currency)}</td>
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
