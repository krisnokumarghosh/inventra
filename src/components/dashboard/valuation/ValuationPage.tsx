import { BadgeDollarSign } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney, unitOf } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { VALUATION_FILTER, type Valuation } from "@/lib/valuation";

export default async function ValuationPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(VALUATION_FILTER, searchParams);
  const { items, totals, total, page, pages, warehouses, choices } = await serverFetch<Valuation>(`/api/valuation${listQuery(filter)}`);

  const base = dashboardPath(role, "valuation");
  const money = (value: string) => formatMoney(value, organization.currency);
  const filtered = Boolean(filter.q || filter.warehouse);
  const figures = [
    { label: "Value, first in first out", value: totals.fifo },
    { label: "Value, weighted average", value: totals.wac },
    { label: "Of it, cannot be sold (FIFO)", value: totals.unsellable },
  ];
  const options = [{ value: "all", label: "All warehouses" }, ...choices.map(({ id, name }) => ({ value: id, label: name }))];

  return (
    <>
      <DashboardPageHeader title="Stock value" description="What your stock is worth at cost." />

      <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-line py-4 max-sm:grid-cols-1">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="type-large font-bold tabular-nums">{money(value)}</dd>
          </div>
        ))}
      </dl>

      {warehouses.length > 1 && (
        <section className="mt-5 text-sm">
          <h2 className="font-bold">By warehouse</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {warehouses.map((warehouse) => (
              <li key={warehouse.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span className="wrap-anywhere">{warehouse.name}</span>
                <span className="tabular-nums">
                  FIFO <strong>{money(warehouse.fifo)}</strong> · Average <strong>{money(warehouse.wac)}</strong>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Value by product" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search products" placeholder="Search name or SKU" selects={[{ name: "warehouse", label: "Warehouse", options }]} />

        {items.length === 0 ? (
          <EmptyList
            icon={BadgeDollarSign}
            title={filtered ? "Nothing matches" : "No stock to value"}
            text={filtered ? "Try another word, or clear the filters." : "Values appear once stock is added or received."}
          >
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="product" filter={filter} base={base} />
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  On hand
                </th>
                <SortHeader label="FIFO" column="fifo" filter={filter} base={base} className="text-right" />
                <SortHeader label="Average" column="wac" filter={filter} base={base} className="text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.productId}>
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">{item.name}</p>
                    <p className="wrap-anywhere text-muted">{item.sku}</p>
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>
                    {formatQuantity(item.quantity)} <span className="text-muted">{unitOf(item.unit).note}</span>
                  </td>
                  {[
                    { key: "fifo", value: item.fifo, each: item.fifoUnit },
                    { key: "wac", value: item.wac, each: item.wacUnit },
                  ].map(({ key, value, each }) => (
                    <td key={key} className={`${CELL} text-right tabular-nums`}>
                      <p className="font-bold">{money(value)}</p>
                      <p className="text-muted max-md:hidden">{money(each)} each</p>
                    </td>
                  ))}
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
          <li>First in, first out: the oldest stock is used first, so stock on hand carries the newest purchase prices.</li>
          <li>Weighted average: each delivery is averaged with what was already there. Sending stock out does not change the average.</li>
          <li>Deliveries count at the price on the purchase order. Opening stock and count surpluses count at the product’s cost price at that time.</li>
          <li>Losses and removals reduce the quantity. A move between warehouses changes no value, and each warehouse uses the same cost per unit.</li>
          <li>On hand includes reserved, damaged, quarantined, expired and in-transit stock.</li>
          <li>Goods a customer sends back count at what they cost when they left. Goods sent back to a supplier are taken out at the price on the purchase order.</li>
          <li>Each product is rounded to 2 decimals, and totals add up the rounded figures.</li>
        </ul>
      </details>
    </>
  );
}
