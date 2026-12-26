import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import ArrivalForm from "@/components/dashboard/transfers/ArrivalForm";
import { TransferActions } from "@/components/dashboard/transfers/TransferActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { unitOf } from "@/lib/product";
import { formatDay, formatQuantity } from "@/lib/stock";
import { TRANSFER_ACTIONS, TRANSFER_STATUS, canMoveStock, transferCode, type TransferDetails } from "@/lib/transfer";

export default async function TransferView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const { transfer, items, history } = await serverFetch<TransferDetails>(`/api/transfers/${encodeURIComponent(id)}`);

  const moment = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: organization.timezone });
  const arriving = canMoveStock(role) && TRANSFER_ACTIONS.receive.from.includes(transfer.status);
  const missing = items.some((item) => Number(item.missing) > 0);
  const amounts = [
    { key: "quantity", label: "Quantity" },
    { key: "received", label: "Arrived" },
    { key: "damaged", label: "Damaged" },
    ...(missing ? [{ key: "missing", label: "Missing" }] : []),
  ] as { key: "quantity" | "received" | "damaged" | "missing"; label: string }[];

  return (
    <>
      <Link href={dashboardPath(role, "transfers")} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All transfers
      </Link>
      <DashboardPageHeader title={transferCode(transfer.number)} description={`${transfer.from} → ${transfer.to} · ${TRANSFER_STATUS[transfer.status].label}`}>
        <TransferActions id={transfer.id} number={transfer.number} status={transfer.status} role={role} />
      </DashboardPageHeader>

      <p className="mt-4 text-sm text-muted">
        Requested by {transfer.requestedBy} · {moment.format(new Date(transfer.createdAt))}
      </p>
      {transfer.note && <p className="mt-1 text-sm whitespace-pre-line wrap-anywhere">{transfer.note}</p>}

      <section aria-label="Products" className="mt-4 text-sm">
        <table className="w-full text-left">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>
                Product
              </th>
              {amounts.map(({ key, label }) => (
                <th key={key} scope="col" className={`${CELL} text-right font-semibold ${key === "quantity" ? "" : "max-md:hidden"}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr key={item.id}>
                <td className={CELL}>
                  <div className="flex items-center gap-3">
                    <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg max-md:hidden" />
                    <div className="min-w-0">
                      <p className="font-bold wrap-anywhere">{item.name}</p>
                      <p className="wrap-anywhere text-muted">
                        {item.sku} · {unitOf(item.unit).note}
                        {item.batchNumber && ` · batch ${item.batchNumber}`}
                        {item.expiryDate && `, expires ${formatDay(item.expiryDate)}`}
                      </p>
                    </div>
                  </div>
                </td>
                {amounts.map(({ key }) => (
                  <td key={key} className={`${CELL} text-right tabular-nums ${key === "quantity" ? "font-bold" : "max-md:hidden"}`}>
                    {formatQuantity(item[key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {arriving && <ArrivalForm key={items.map((item) => item.remaining).join()} id={transfer.id} to={transfer.to} items={items} />}

      <section className="mt-6 text-sm">
        <h2 className="font-bold">History</h2>
        <ul className="mt-2 divide-y divide-line border-t border-line">
          {history.map((entry) => (
            <li key={entry.id} className="py-3">
              <p className="wrap-anywhere">{entry.summary}</p>
              <p className="text-muted">
                {entry.user} · {moment.format(new Date(entry.createdAt))}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
