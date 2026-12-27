import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import InspectReturn from "@/components/dashboard/returns/InspectReturn";
import { conditionLabel } from "@/lib/adjustment";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery } from "@/lib/list";
import { formatMoney, unitOf } from "@/lib/product";
import { orderCode } from "@/lib/purchase-order";
import { RETURN_KINDS, RETURN_STATUS, canInspectReturns, returnCode, type ReturnDetails } from "@/lib/return";
import { salesCode } from "@/lib/sales-order";
import { formatQuantity } from "@/lib/stock";

export default async function ReturnView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const details = await serverFetch<ReturnDetails>(`/api/returns/${encodeURIComponent(id)}`);
  const { kind, items, status, total } = details;

  const base = dashboardPath(role, "returns");
  const code = returnCode(kind, details.number);
  const { party, order } = RETURN_KINDS[kind];
  const { moment, dateFormat } = await organizationDates(organization.timezone);
  const by = (name: string | null, at: string | null) => (name && at ? `${name} · ${moment(at)}` : "Not yet");
  const facts = [
    { label: party, value: details.party },
    { label: order, value: kind === "sales" ? salesCode(details.orderNumber) : orderCode(details.orderNumber) },
    { label: "Recorded", value: by(details.createdBy, details.createdAt) },
    ...(kind === "sales" ? [{ label: "Inspected", value: by(details.decidedBy, details.decidedAt) }] : []),
    ...(total ? [{ label: "Taken off what you owe", value: formatMoney(total, organization.currency) }] : []),
  ];
  const inspecting = status === "REQUESTED" && canInspectReturns(role);

  return (
    <>
      <Link href={base + listQuery({ view: kind })} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All returns
      </Link>
      <DashboardPageHeader title={code} description={kind === "sales" ? RETURN_STATUS[status].label : "Sent back to the supplier"} />

      <dl className="mt-6 grid grid-cols-4 gap-x-6 gap-y-3 text-sm max-md:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="font-bold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm whitespace-pre-line wrap-anywhere">{details.reason}</p>

      {inspecting ? (
        <InspectReturn id={id} code={code} items={items} dateFormat={dateFormat} />
      ) : (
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
                    {[item.sku, item.batchNumber && `batch ${item.batchNumber}`, kind === "purchase" && `from ${item.warehouse}`].filter(Boolean).join(" · ")}
                  </p>
                  {item.condition && (
                    <p className="text-muted">
                      {kind === "sales" ? "Went to" : "Taken from"} {conditionLabel(item.condition).toLowerCase()} stock
                    </p>
                  )}
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                  <strong>{formatQuantity(item.quantity)}</strong> {unitOf(item.unit).note}
                  {item.value && <p className="text-muted">{formatMoney(item.value, organization.currency)}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
