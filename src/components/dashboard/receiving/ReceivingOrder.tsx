import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import ReceiveForm from "@/components/dashboard/receiving/ReceiveForm";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { unitOf } from "@/lib/product";
import { ORDER_STATUS, orderCode } from "@/lib/purchase-order";
import { canReceive, receiptCode, type ReceivingDetails } from "@/lib/receiving";
import { formatDay, formatQuantity } from "@/lib/stock";

/** One order from the warehouse's side: what is still to come, the form to book it in, and earlier deliveries. */
export default async function ReceivingOrder({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const { order, lines, warehouses, receipts, today } = await serverFetch<ReceivingDetails>(`/api/receiving/${encodeURIComponent(id)}`);

  const open = order.status === "ORDERED" || order.status === "PARTIALLY_RECEIVED";
  const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: organization.timezone });
  const expected = order.expectedDate ? ` · expected ${formatDay(order.expectedDate)}` : "";

  return (
    <>
      <Link href={dashboardPath(role, "receiving")} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All deliveries
      </Link>
      <DashboardPageHeader title={`Receive ${orderCode(order.number)}`} description={`${order.supplier} · ${ORDER_STATUS[order.status].label}${expected}`} />

      <section className="mt-6 text-sm">
        <table className="w-full text-left">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>
                Product
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Ordered
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Arrived
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                To come
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {lines.map((line) => (
              <tr key={line.productId}>
                <td className={CELL}>
                  <div className="flex items-center gap-3">
                    <ProductImage src={line.image} sizes="4rem" className="size-11 rounded-lg max-md:hidden" />
                    <div className="min-w-0">
                      <p className="font-bold wrap-anywhere">{line.name}</p>
                      <p className="wrap-anywhere text-muted">
                        {line.sku} · {unitOf(line.unit).note}
                      </p>
                    </div>
                  </div>
                </td>
                <td className={`${CELL} text-right tabular-nums`}>{formatQuantity(line.ordered)}</td>
                <td className={`${CELL} text-right tabular-nums`}>{formatQuantity(line.received)}</td>
                <td className={`${CELL} text-right font-bold tabular-nums`}>{formatQuantity(line.remaining)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {open && canReceive(role) && <ReceiveForm key={receipts.length} orderId={order.id} lines={lines} warehouses={warehouses} today={today} />}

      <section className="mt-6 text-sm">
        <h2 className="font-bold">Deliveries so far</h2>
        {receipts.length === 0 ? (
          <p className="mt-2 border-t border-line py-4 text-muted">Nothing has arrived yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {receipts.map((receipt) => (
              <li key={receipt.id} className="py-3">
                <p className="font-bold wrap-anywhere">
                  {receiptCode(receipt.number)} into {receipt.warehouse}
                </p>
                <p className="text-muted">
                  {receipt.user} · <time dateTime={receipt.createdAt}>{date.format(new Date(receipt.createdAt))}</time>
                </p>
                <ul className="mt-1">
                  {receipt.items.map((item) => (
                    <li key={item.name} className="wrap-anywhere">
                      {item.name}: {formatQuantity(item.quantity)} {unitOf(item.unit).note}
                      {Number(item.damaged) > 0 && `, ${formatQuantity(item.damaged)} damaged`}
                      {item.batchNumber && ` · batch ${item.batchNumber}`}
                    </li>
                  ))}
                </ul>
                {receipt.note && <p className="mt-1 whitespace-pre-line wrap-anywhere text-muted">{receipt.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
