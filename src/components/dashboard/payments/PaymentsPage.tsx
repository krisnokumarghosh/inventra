import { Wallet } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { NewPayment, VoidPayment } from "@/components/dashboard/payments/PaymentActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { PAYMENT_FILTER, PAYMENT_METHODS, canRecordPayments, type PaymentList } from "@/lib/payment";
import { formatMoney } from "@/lib/product";
import { todayIn } from "@/lib/stock";

const BADGE = "inline-block rounded-full px-2 py-0.5 font-bold";

export default async function PaymentsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(PAYMENT_FILTER, searchParams);
  const { suppliers, totals, payments, total, page, pages } = await serverFetch<PaymentList>(`/api/payments${listQuery(filter)}`);

  const { currency, timezone } = organization;
  const { day, dateFormat } = await organizationDates(timezone);
  const canRecord = canRecordPayments(role);
  const base = dashboardPath(role, "payments");
  const isFiltered = Boolean(filter.q || (filter.supplier && filter.supplier !== "all") || (filter.method && filter.method !== "all"));

  const supplierOptions = [{ value: "all", label: "All suppliers" }, ...suppliers.map(({ supplierId, name }) => ({ value: supplierId, label: name }))];
  const methodOptions = [{ value: "all", label: "All methods" }, ...Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label }))];

  return (
    <>
      <DashboardPageHeader title="Supplier payments" description="What you have paid your suppliers, and what you still owe them.">
        {canRecord && <NewPayment currency={currency} today={todayIn(timezone)} dateFormat={dateFormat} />}
      </DashboardPageHeader>

      <p role="note" className="mt-4 rounded-xl bg-mist px-4 py-3 text-sm text-ink">
        <strong>This is a record only.</strong> Inventra does not send money. Pay your suppliers outside the app, then record the payment here. A payment can be voided
        if it was entered by mistake, but it is never deleted.
      </p>

      <section aria-labelledby="owed-heading" className="mt-6">
        <h2 id="owed-heading" className="font-bold">
          Owed to suppliers
        </h2>
        <p className="mt-0.5 text-sm text-muted">Goods received, at the order price, less goods sent back and the payments recorded. Voided payments do not count. An amount below zero is a credit with that supplier.</p>

        {suppliers.length === 0 ? (
          <EmptyList icon={Wallet} title="No suppliers yet" text="Add a supplier first. Then record the payments you make to them." />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className={`${CELL} font-semibold`}>
                    Supplier
                  </th>
                  <th scope="col" className={`${CELL} text-right font-semibold`}>
                    Goods received
                  </th>
                  <th scope="col" className={`${CELL} text-right font-semibold`}>
                    Paid
                  </th>
                  <th scope="col" className={`${CELL} text-right font-semibold`}>
                    Still owed
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {suppliers.map((supplier) => (
                  <tr key={supplier.supplierId} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} wrap-anywhere`}>
                      {supplier.name}
                      {supplier.status === "ARCHIVED" && <span className="ml-2 text-muted">Archived</span>}
                    </td>
                    <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(supplier.goods, currency)}</td>
                    <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(supplier.paid, currency)}</td>
                    <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums`}>{formatMoney(supplier.owed, currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line font-bold">
                <tr>
                  <th scope="row" className={CELL}>
                    Total
                  </th>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(totals.goods, currency)}</td>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(totals.paid, currency)}</td>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatMoney(totals.owed, currency)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="history-heading" className="mt-8 flex flex-1 flex-col">
        <h2 id="history-heading" className="font-bold">
          Payment history
        </h2>
        <div className="mt-3">
          <ListFilters
            filter={filter}
            label="Search payments"
            placeholder="Search supplier, reference or order number"
            selects={[
              { name: "supplier", label: "Supplier", options: supplierOptions },
              { name: "method", label: "Method", options: methodOptions },
            ]}
          />
        </div>

        {payments.length === 0 ? (
          <EmptyList
            icon={Wallet}
            title={isFiltered ? "No payments match" : "No payments yet"}
            text={isFiltered ? "Try another word, or clear the filters." : canRecord ? "Use “Record payment” after you pay a supplier. It is only a record." : "Payments appear here once your team records them."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <SortHeader label="Date paid" column="date" filter={filter} base={base} />
                  <SortHeader label="Supplier" column="supplier" filter={filter} base={base} />
                  <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                    Order
                  </th>
                  <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                    Method
                  </th>
                  <SortHeader label="Amount" column="amount" filter={filter} base={base} className="text-right" />
                  <th scope="col" className={`${CELL} font-semibold`}>
                    Status
                  </th>
                  {canRecord && (
                    <th scope="col" className={`${CELL} font-semibold`}>
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payments.map((payment) => (
                  <tr key={payment.id} className={`transition-colors duration-300 ${payment.voided ? "text-muted" : "hover:bg-green-50/60"}`}>
                    <td className={`${CELL} whitespace-nowrap`}>{day(payment.paidOn)}</td>
                    <td className={`${CELL} wrap-anywhere`}>
                      {payment.supplier.name}
                      <p className="text-muted md:hidden">
                        {payment.order ?? "No order"} · {PAYMENT_METHODS[payment.method]}
                      </p>
                    </td>
                    <td className={`${CELL} max-md:hidden`}>{payment.order ?? <span className="text-muted">No specific order</span>}</td>
                    <td className={`${CELL} max-md:hidden`}>
                      {PAYMENT_METHODS[payment.method]}
                      {payment.reference && <p className="text-muted wrap-anywhere">Ref. {payment.reference}</p>}
                    </td>
                    <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums ${payment.voided ? "line-through" : ""}`}>
                      {formatMoney(payment.amount, currency)}
                    </td>
                    <td className={CELL}>
                      {payment.voided ? <span className={`${BADGE} bg-danger-100 text-danger`}>Voided</span> : <span className={`${BADGE} bg-green-100 text-green`}>Recorded</span>}
                      <p className="text-muted">by {payment.recordedBy}</p>
                    </td>
                    {canRecord && (
                      <td className={`${CELL} text-right`}>
                        {!payment.voided && <VoidPayment id={payment.id} supplier={payment.supplier.name} amount={payment.amount} currency={currency} />}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="payment" filter={filter} base={base} />
      </section>
    </>
  );
}
