import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import { QuotationDecision } from "@/components/dashboard/quotations/QuotationActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { formatMoney, unitOf } from "@/lib/product";
import { QUOTATION_STATUS, canAccept, canEditQuotations, quotationCode, type QuotationDetails } from "@/lib/quotation";
import { formatDay, formatQuantity, todayIn } from "@/lib/stock";

const LINK = "font-bold hover:text-green hover:underline";

/** One quotation: who offered it, what prices it gives, and what happened to it. */
export default async function QuotationView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const { quotation, items, history } = await serverFetch<QuotationDetails>(`/api/quotations/${encodeURIComponent(id)}`);

  const { currency, timezone } = organization;
  const base = dashboardPath(role, "quotations");
  const suppliers = dashboardPath(role, "suppliers");
  const products = dashboardPath(role, "products");
  const status = QUOTATION_STATUS[quotation.status];
  const today = todayIn(timezone);
  const moment = (value: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(new Date(value));
  const code = quotationCode(quotation.number);

  const facts = [
    {
      label: "Supplier",
      value: (
        <Link href={`${suppliers}/${quotation.supplier.id}`} className={LINK}>
          {quotation.supplier.name}
        </Link>
      ),
    },
    {
      label: "Prices valid until",
      value: (
        <>
          {quotation.validUntil ? formatDay(quotation.validUntil) : "Not set"}
          {quotation.status === "OPEN" && quotation.expired && <span className="ml-2 text-danger">Expired</span>}
        </>
      ),
    },
    { label: "Recorded by", value: quotation.createdBy },
    { label: "Recorded", value: moment(quotation.createdAt) },
    { label: "Total of lines", value: formatMoney(quotation.total, currency) },
  ];

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All quotations
      </Link>
      <DashboardPageHeader title={code} description={status.label}>
        {canEditQuotations(role) && (
          <QuotationDecision
            id={quotation.id}
            number={quotation.number}
            supplier={quotation.supplier.name}
            status={quotation.status}
            acceptable={canAccept(quotation.status, quotation.validUntil, today)}
            expired={quotation.status === "OPEN" && quotation.expired}
          />
        )}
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
        {quotation.note && (
          <div className="border-b border-line py-3">
            <h2 className="text-muted">Note</h2>
            <p className="whitespace-pre-line wrap-anywhere">{quotation.note}</p>
          </div>
        )}
      </section>

      <section aria-label="Prices" className="mt-6 text-sm">
        <h2 className="font-bold">Prices offered</h2>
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
                Unit price
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((item) => (
              <tr key={item.productId}>
                <td className={CELL}>
                  <Link href={`${products}/${item.productId}`} className={`wrap-anywhere ${LINK}`}>
                    {item.name}
                  </Link>
                  <p className="wrap-anywhere text-muted">{item.sku}</p>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                  {formatQuantity(item.quantity)} <span className="text-muted">{unitOf(item.unit).note}</span>
                </td>
                <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(item.price, currency)}</td>
                <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums max-md:hidden`}>{formatMoney(item.total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="History" className="mt-6 text-sm">
        <h2 className="font-bold">History</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-muted">Nothing has happened to this quotation yet.</p>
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
