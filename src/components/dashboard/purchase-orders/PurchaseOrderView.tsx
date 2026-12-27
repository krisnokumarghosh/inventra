import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import { PurchaseOrderActions } from "@/components/dashboard/purchase-orders/PurchaseOrderActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { formatMoney, unitOf } from "@/lib/product";
import { returnCode } from "@/lib/return";
import { canReceive } from "@/lib/receiving";
import { ORDER_STATUS, canEditPurchaseOrders, orderCode, type PurchaseOrderDetails } from "@/lib/purchase-order";
import { formatQuantity, todayIn } from "@/lib/stock";

const LINK = "font-bold hover:text-green hover:underline";

/** One order: who it is for, what is on it, and what happened to it. */
export default async function PurchaseOrderView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const details = await serverFetch<PurchaseOrderDetails>(`/api/purchase-orders/${encodeURIComponent(id)}`);
  const { order, items, history, returns } = details;

  const { currency, timezone } = organization;
  const base = dashboardPath(role, "purchase-orders");
  const products = dashboardPath(role, "products");
  const status = ORDER_STATUS[order.status];
  const { moment, day, dayOf } = await organizationDates(timezone);

  const facts = [
    {
      label: "Supplier",
      value: (
        <Link href={`${dashboardPath(role, "suppliers")}/${order.supplier.id}`} className={LINK}>
          {order.supplier.name}
        </Link>
      ),
    },
    { label: "Expected delivery", value: order.expectedDate ? day(order.expectedDate) : "Not set" },
    { label: "Ordered", value: order.orderedAt ? moment(order.orderedAt) : "Not ordered" },
    { label: "Created by", value: order.createdBy },
    { label: "Created", value: moment(order.createdAt) },
    { label: "Total", value: formatMoney(order.total, currency) },
  ];

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All orders
      </Link>
      <DashboardPageHeader title={orderCode(order.number)} description={status.label}>
        {canEditPurchaseOrders(role) && <PurchaseOrderActions details={details} currency={currency} today={todayIn(timezone)} base={base} />}
      </DashboardPageHeader>

      {canReceive(role) && (order.status === "ORDERED" || order.status === "PARTIALLY_RECEIVED") && (
        <Link href={`${dashboardPath(role, "receiving")}/${order.id}`} className="mt-4 inline-block w-fit text-sm font-bold text-green underline">
          Receive this order
        </Link>
      )}

      <section aria-label="Details" className="mt-6 text-sm">
        <dl className="grid grid-cols-3 gap-x-6 max-md:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="border-b border-line py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-bold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {order.note && (
          <div className="border-b border-line py-3">
            <h2 className="text-muted">Note</h2>
            <p className="whitespace-pre-line wrap-anywhere">{order.note}</p>
          </div>
        )}
      </section>

      <section className="mt-6 text-sm">
        <h2 className="font-bold">Products</h2>
        <table className="mt-2 w-full border-t border-line text-left">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>
                Product
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Quantity
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Arrived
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
                    <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg" />
                    <div className="min-w-0">
                      <Link href={`${products}/${item.productId}`} className={`wrap-anywhere ${LINK}`}>
                        {item.name}
                      </Link>
                      <p className="wrap-anywhere text-muted">{item.sku}</p>
                    </div>
                  </div>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                  {formatQuantity(item.quantity)} <span className="text-muted">{unitOf(item.unit).note}</span>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatQuantity(item.received)}</td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:hidden`}>{formatMoney(item.price, currency)}</td>
                <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums`}>{formatMoney(item.total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {returns.length > 0 && (
        <section className="mt-6 text-sm">
          <h2 className="font-bold">Sent back to the supplier</h2>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {returns.map((entry) => (
              <li key={entry.id} className="flex flex-wrap gap-x-3 py-3">
                <Link href={`${dashboardPath(role, "returns")}/${entry.id}`} className={LINK}>
                  {returnCode("purchase", entry.number)}
                </Link>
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
