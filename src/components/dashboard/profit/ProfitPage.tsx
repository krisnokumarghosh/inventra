import { Calculator } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney, unitOf } from "@/lib/product";
import { METHODS, PERIODS, PROFIT_FILTER, type ProfitReport } from "@/lib/profit";
import { formatQuantity } from "@/lib/stock";

export default async function ProfitPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(PROFIT_FILTER, searchParams);
  const { items, totals, other, total, page, pages } = await serverFetch<ProfitReport>(`/api/profit${listQuery(filter)}`);

  const base = dashboardPath(role, "profit");
  const money = (value: string) => formatMoney(value, organization.currency);
  const filtered = Boolean(filter.q || filter.period);
  const average = filter.method === "wac";
  const figures = [
    { label: "Sales", value: money(totals.sales) },
    { label: "Cost of goods sold", value: money(totals.cost) },
    { label: "Gross profit", value: money(totals.profit), loss: Number(totals.profit) < 0 },
    { label: "Margin", value: totals.margin ? `${totals.margin}%` : "—" },
  ];

  return (
    <>
      <DashboardPageHeader title="Costs and profit" description="Cost of goods sold and gross profit." />

      <dl className="mt-6 grid grid-cols-4 gap-4 border-y border-line py-4 max-md:grid-cols-2">
        {figures.map(({ label, value, loss }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className={`type-large font-bold tabular-nums ${loss ? "text-danger" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {total > 0 && (
        <p className="mt-2 text-sm text-muted">
          With {average ? "first in, first out" : "weighted average"} the cost would be {money(other.cost)} and the gross profit {money(other.profit)}.
        </p>
      )}

      <section aria-label="Profit by product" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search products"
          placeholder="Search name or SKU"
          selects={[
            { name: "period", label: "Period", options: PERIODS },
            { name: "method", label: "Costing method", options: METHODS },
          ]}
        />

        {items.length === 0 ? (
          <EmptyList
            icon={Calculator}
            title={filtered ? "Nothing matches" : "Nothing sent this month"}
            text={filtered ? "Try another period or word, or clear the filters." : "Figures appear when you send a dispatch. Choose another period to look further back."}
          >
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="product" filter={filter} base={base} />
                <SortHeader label="Sales" column="sales" filter={filter} base={base} className="text-right" />
                <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                  Cost
                </th>
                <SortHeader label="Profit" column="profit" filter={filter} base={base} className="text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.productId}>
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">{item.name}</p>
                    <p className="wrap-anywhere text-muted">
                      {formatQuantity(item.quantity)} {unitOf(item.unit).note} sent
                    </p>
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>{money(item.sales)}</td>
                  <td className={`${CELL} text-right tabular-nums max-md:hidden`}>{money(item.cost)}</td>
                  <td className={`${CELL} text-right tabular-nums`}>
                    <p className={`font-bold ${Number(item.profit) < 0 ? "text-danger" : ""}`}>{money(item.profit)}</p>
                    {item.margin && <p className="text-muted">{item.margin}%</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="product" filter={filter} base={base} />
      </section>

      <details className="mt-6 text-sm">
        <summary className="cursor-pointer font-bold">How this is worked out</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li>Sales are what was sent, at the price on the order, counted on the day it was sent. Confirmed orders that have not left are not counted.</li>
          <li>Cost of goods sold uses the same costing as Stock value, as things stood when each dispatch left.</li>
          <li>Gross profit is sales minus cost of goods sold. Rent, wages, delivery, tax, discounts and stock losses are not taken off.</li>
          <li>A completed customer return takes its sales, at the order price, and its cost back out, on the day it was inspected. This also counts damaged and quarantined goods, which stay in stock at cost.</li>
          <li>Each product is rounded to 2 decimals, and totals add up the rounded figures.</li>
        </ul>
      </details>
    </>
  );
}
