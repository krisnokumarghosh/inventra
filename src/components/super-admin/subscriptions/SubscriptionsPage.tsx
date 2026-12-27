import { CreditCard } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { PLANS, PLAN_NAMES } from "@/lib/billing";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney } from "@/lib/product";
import { formatDay } from "@/lib/stock";
import { SUBSCRIPTION_FILTER, type SubscriptionList } from "@/lib/super-admin/subscriptions";

const BADGE = "inline-block rounded-full px-2 py-0.5 font-bold";
const CARD = "rounded-xl border border-line p-4";
const BASE = "/super-admin/subscriptions";

const money = (cents: number, currency: string) => formatMoney(cents / 100, currency.toUpperCase());

export default async function SubscriptionsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperAdmin();
  const filter = readFilter(SUBSCRIPTION_FILTER, searchParams);
  const { plans, revenue, payments, total, page, pages } = await serverFetch<SubscriptionList>(`/api/super-admin/subscriptions${listQuery(filter)}`);

  const isFiltered = Boolean(filter.q || (filter.plan && filter.plan !== "all"));
  const planOptions = [{ value: "all", label: "All plans" }, ...PLANS.map((plan) => ({ value: plan, label: PLAN_NAMES[plan] }))];

  return (
    <>
      <DashboardPageHeader title="Subscriptions" description="Which plans organizations are on, and what they have paid for them.">
        <a href="/api/super-admin/export?report=payments" download className="rounded-lg border border-line px-3 py-1.5 text-sm font-bold hover:bg-green-50">
          Export CSV
        </a>
      </DashboardPageHeader>

      <section aria-labelledby="plans-heading" className="mt-6">
        <h2 id="plans-heading" className="font-bold">
          Organizations by plan
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {plans.map(({ plan, organizations }) => (
            <div key={plan} className={CARD}>
              <dt className="text-sm text-muted">{PLAN_NAMES[plan]}</dt>
              <dd className="type-large font-bold tabular-nums">{organizations}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="revenue-heading" className="mt-6">
        <h2 id="revenue-heading" className="font-bold">
          Total revenue
        </h2>
        {revenue.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No plan has been paid for yet.</p>
        ) : (
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            {revenue.map(({ currency, amount, payments: count }) => (
              <div key={currency} className={CARD}>
                <dt className="text-sm text-muted">{currency.toUpperCase()}</dt>
                <dd className="type-large font-bold wrap-anywhere tabular-nums">{money(amount, currency)}</dd>
                <dd className="text-sm text-muted">
                  From {count} {count === 1 ? "payment" : "payments"}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section aria-labelledby="payments-heading" className="mt-8 flex flex-1 flex-col">
        <h2 id="payments-heading" className="font-bold">
          Plan payments
        </h2>
        <div className="mt-3">
          <ListFilters
            filter={filter}
            label="Search plan payments"
            placeholder="Search organization or who paid"
            selects={[{ name: "plan", label: "Plan", options: planOptions }]}
          />
        </div>

        {payments.length === 0 ? (
          <EmptyList
            icon={CreditCard}
            title={isFiltered ? "No payments match" : "No payments yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Payments appear here once an organization pays for a plan."}
          >
            {isFiltered && <ClearFilters href={BASE} />}
          </EmptyList>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <SortHeader label="Organization" column="organization" filter={filter} base={BASE} />
                  <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                    Paid by
                  </th>
                  <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                    Plan
                  </th>
                  <SortHeader label="Amount" column="amount" filter={filter} base={BASE} className="text-right" />
                  <SortHeader label="Date" column="date" filter={filter} base={BASE} />
                  <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payments.map((payment) => {
                  const receipt = payment.emailed ? (
                    <span className={`${BADGE} bg-green-100 text-green`}>Emailed</span>
                  ) : (
                    <span className={`${BADGE} bg-danger-100 text-danger`}>Not emailed</span>
                  );

                  return (
                    <tr key={payment.id} className="transition-colors duration-300 hover:bg-green-50/60">
                      <td className={`${CELL} wrap-anywhere`}>
                        {payment.organization}
                        <div className="text-muted md:hidden">
                          {PLAN_NAMES[payment.plan]} · {payment.paidBy.name}
                          <p className="mt-1">{receipt}</p>
                        </div>
                      </td>
                      <td className={`${CELL} wrap-anywhere max-md:hidden`}>
                        {payment.paidBy.name}
                        <p className="text-muted">{payment.paidBy.email}</p>
                      </td>
                      <td className={`${CELL} max-md:hidden`}>{PLAN_NAMES[payment.plan]}</td>
                      <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums`}>{money(payment.amount, payment.currency)}</td>
                      <td className={`${CELL} whitespace-nowrap`}>{formatDay(payment.paidAt)}</td>
                      <td className={`${CELL} max-md:hidden`}>{receipt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="payment" filter={filter} base={BASE} />
      </section>
    </>
  );
}
