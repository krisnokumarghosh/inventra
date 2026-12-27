import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import { SalesOrderActions } from "@/components/dashboard/sales-orders/SalesOrderActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { formatMoney, unitOf } from "@/lib/product";
import { RETURN_STATUS, returnCode } from "@/lib/return";
import { SALES_STATUS, canEditSalesOrders, salesCode, type SalesOrderDetails } from "@/lib/sales-order";
import { formatQuantity, todayIn } from "@/lib/stock";

export default async function SalesOrderView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const details = await serverFetch<SalesOrderDetails>(`/api/sales-orders/${encodeURIComponent(id)}`);
  const { order, items, history, returns } = details;

  const base = dashboardPath(role, "sales-orders");
  const { moment, day, dayOf } = await organizationDates(organization.timezone);
  const facts = [
    { label: "Customer", value: [order.customerName, order.customerPhone].filter(Boolean).join(" · ") },
    { label: "Sent from", value: order.warehouse.name },
    { label: "Needed by", value: order.dueDate ? day(order.dueDate) : "Not set" },
    { label: "Created", value: `${order.createdBy} · ${moment(order.createdAt)}` },
  ];

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All sales orders
      </Link>
      <DashboardPageHeader title={salesCode(order.number)} description={`${order.customerName} · ${SALES_STATUS[order.status].label}`}>
        {canEditSalesOrders(role) && <SalesOrderActions details={details} currency={organization.currency} today={todayIn(organization.timezone)} base={base} />}
      </DashboardPageHeader>

      <dl className="mt-6 grid grid-cols-4 gap-x-6 gap-y-3 text-sm max-md:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="font-bold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {order.note && <p className="mt-3 text-sm whitespace-pre-line wrap-anywhere">{order.note}</p>}

      <section aria-label="Products" className="mt-6 text-sm">
        <table className="w-full text-left">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>
                Product
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Quantity
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Held
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                Price
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr key={item.productId}>
                <td className={CELL}>
                  <div className="flex items-center gap-3">
                    <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg max-md:hidden" />
                    <div className="min-w-0">
                      <p className="font-bold wrap-anywhere">{item.name}</p>
                      <p className="wrap-anywhere text-muted">
                        {item.sku} · {unitOf(item.unit).note}
                        {item.batches.length > 0 && ` · batch ${item.batches.join(", ")}`}
                      </p>
                    </div>
                  </div>
                </td>
                <td className={`${CELL} text-right tabular-nums`}>{formatQuantity(item.quantity)}</td>
                <td className={`${CELL} text-right tabular-nums`}>
                  {formatQuantity(item.held)}
                  {Number(item.sent) > 0 && <span className="block text-muted">{formatQuantity(item.sent)} sent</span>}
                  {Number(item.backorder) > 0 && <span className="block font-bold text-danger">{formatQuantity(item.backorder)} backorder</span>}
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:hidden`}>{formatMoney(item.price, organization.currency)}</td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(item.total, organization.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-line px-3 py-3 text-right">
          Total <strong className="tabular-nums">{formatMoney(order.total, organization.currency)}</strong>
        </p>
      </section>

      {returns.length > 0 && (
        <section className="mt-6 text-sm">
          <h2 className="font-bold">Returns</h2>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {returns.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <Link href={`${dashboardPath(role, "returns")}/${entry.id}`} className="font-bold hover:text-green hover:underline">
                  {returnCode("sales", entry.number)}
                </Link>
                <span className={`rounded-full px-2 py-0.5 font-bold ${RETURN_STATUS[entry.status].className}`}>{RETURN_STATUS[entry.status].label}</span>
                <span className="text-muted">{dayOf(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 text-sm">
        <h2 className="font-bold">History</h2>
        <ul className="mt-2 divide-y divide-line border-t border-line">
          {history.map((entry) => (
            <li key={entry.id} className="py-3">
              <p className="wrap-anywhere">{entry.summary}</p>
              <p className="text-muted">
                {entry.user} · {moment(entry.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
