import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import { RequisitionActions } from "@/components/dashboard/requisitions/RequisitionActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { unitOf } from "@/lib/product";
import { REQUEST_STATUS, requestCode, type RequestDetails } from "@/lib/purchase-request";
import { formatQuantity } from "@/lib/stock";

/** One request: who asked, what for, and what was decided. */
export default async function RequisitionView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const details = await serverFetch<RequestDetails>(`/api/purchase-requests/${encodeURIComponent(id)}`);
  const { request, items, history } = details;

  const base = dashboardPath(role, "requisitions");
  const products = dashboardPath(role, "products");
  const status = REQUEST_STATUS[request.status];
  const moment = (value: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: organization.timezone }).format(new Date(value));
  const decided = request.decidedAt && request.decidedBy ? `${request.decidedBy} · ${moment(request.decidedAt)}` : "Not decided yet";

  const facts = [
    { label: "Requested by", value: request.requester },
    { label: "Created", value: moment(request.createdAt) },
    { label: request.status === "CANCELLED" ? "Cancelled by" : "Decided by", value: decided },
  ];

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All requests
      </Link>
      <DashboardPageHeader title={requestCode(request.number)} description={status.label}>
        <RequisitionActions details={details} />
      </DashboardPageHeader>

      <section aria-label="Details" className="mt-6 text-sm">
        <dl className="grid grid-cols-3 gap-x-6 max-md:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="border-b border-line py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-bold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {request.note && (
          <div className="border-b border-line py-3">
            <h2 className="text-muted">Note</h2>
            <p className="whitespace-pre-line wrap-anywhere">{request.note}</p>
          </div>
        )}
        {request.decisionNote && (
          <div className="border-b border-line py-3">
            <h2 className="text-muted">Decision note</h2>
            <p className="whitespace-pre-line wrap-anywhere">{request.decisionNote}</p>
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
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr key={item.productId}>
                <td className={CELL}>
                  <div className="flex items-center gap-3">
                    <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg" />
                    <div className="min-w-0">
                      <Link href={`${products}/${item.productId}`} className="wrap-anywhere font-bold hover:text-green hover:underline">
                        {item.name}
                      </Link>
                      <p className="wrap-anywhere text-muted">{item.sku}</p>
                    </div>
                  </div>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                  {formatQuantity(item.quantity)} <span className="text-muted">{unitOf(item.unit).note}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 text-sm">
        <h2 className="font-bold">History</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-muted">Nothing has happened to this request yet.</p>
        ) : (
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
        )}
      </section>
    </>
  );
}
