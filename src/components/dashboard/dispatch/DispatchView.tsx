import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DispatchActions from "@/components/dashboard/dispatch/DispatchActions";
import { CELL } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { DISPATCH_STATUS, canDispatch, dispatchCode, type DispatchDetails } from "@/lib/dispatch";
import { unitOf } from "@/lib/product";
import { salesCode } from "@/lib/sales-order";
import { formatDay, formatQuantity } from "@/lib/stock";

export default async function DispatchView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const { dispatch, items } = await serverFetch<DispatchDetails>(`/api/dispatches/${encodeURIComponent(id)}`);

  const base = dashboardPath(role, "dispatch");
  const code = dispatchCode(dispatch.number);
  const moment = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: organization.timezone });
  const by = (name: string | null, at: string | null) => (name && at ? `${name} · ${moment.format(new Date(at))}` : "Not yet");
  const facts = [
    { label: "Customer", value: [dispatch.customerName, dispatch.customerPhone].filter(Boolean).join(" · ") },
    { label: "Sent from", value: dispatch.warehouse },
    { label: "Packed", value: by(dispatch.packedBy, dispatch.createdAt) },
    { label: "Sent", value: by(dispatch.sentBy, dispatch.sentAt) },
  ];
  const notes = [dispatch.orderNote, dispatch.note].filter(Boolean);

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All dispatches
      </Link>
      <DashboardPageHeader title={code} description={`${salesCode(dispatch.orderNumber)} · ${DISPATCH_STATUS[dispatch.status].label}`}>
        {dispatch.status === "PACKED" && canDispatch(role) && <DispatchActions id={id} code={code} />}
      </DashboardPageHeader>

      <dl className="mt-6 grid grid-cols-4 gap-x-6 gap-y-3 text-sm max-md:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="font-bold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {notes.map((note) => (
        <p key={note} className="mt-3 text-sm whitespace-pre-line wrap-anywhere">
          {note}
        </p>
      ))}

      <table className="mt-6 w-full text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className={`${CELL} font-semibold`}>
              Product
            </th>
            <th scope="col" className={`${CELL} text-right font-semibold`}>
              Quantity
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((item) => (
            <tr key={item.id}>
              <td className={CELL}>
                <p className="font-bold wrap-anywhere">{item.product}</p>
                <p className="wrap-anywhere text-muted">
                  {item.sku}
                  {item.batchNumber && ` · batch ${item.batchNumber}`}
                </p>
                {item.expiryDate && (
                  <p className={item.expired ? "font-bold text-danger" : "text-muted"}>
                    {item.expired ? "Expired" : "Expires"} {formatDay(item.expiryDate)}
                  </p>
                )}
              </td>
              <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                <strong>{formatQuantity(item.quantity)}</strong> {unitOf(item.unit).note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
