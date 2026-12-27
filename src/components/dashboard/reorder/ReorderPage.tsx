import Link from "next/link";
import { CircleCheck, RefreshCw } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { DEFAULT_LEAD_DAYS, SAFETY_DAYS } from "@/lib/insights";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatMoney, unitOf } from "@/lib/product";
import { canEditPurchaseOrders } from "@/lib/purchase-order";
import { REORDER_FILTER, type ReorderList } from "@/lib/reorder";
import { formatQuantity } from "@/lib/stock";

export default async function ReorderPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(REORDER_FILTER, searchParams);
  const { items, total, page, pages, counts } = await serverFetch<ReorderList>(`/api/reorder${listQuery(filter)}`);

  const { currency } = organization;
  const base = dashboardPath(role, "reorder");
  const products = dashboardPath(role, "products");
  const isFiltered = Boolean(filter.q);
  const canOrder = canEditPurchaseOrders(role);
  const orders = dashboardPath(role, "purchase-orders");
  const tiles = [
    { label: "Needs ordering", value: counts.due },
    { label: "Out of stock", value: counts.out },
    { label: "No maximum set", value: counts.noMaximum },
  ];

  return (
    <>
      <DashboardPageHeader title="Reorder" description="Products at or below their reorder point, and how much to order." />

      <p className="mt-3 max-w-3xl text-sm text-muted">
        Reorder point: the minimum stock, or what sells during delivery plus {SAFETY_DAYS} days of safety stock, whichever is higher. Demand is the daily average sent over the last 90 days, less
        returns. Delivery time is the cheapest supplier’s, or {DEFAULT_LEAD_DAYS} days when unknown. The order fills up to the maximum, plus what sells while it is on the way.
      </p>

      <ul className="mt-6 grid grid-cols-3 gap-3 max-md:gap-2">
        {tiles.map(({ label, value }) => (
          <li key={label} className="rounded-2xl bg-green-50 p-4 max-md:p-3">
            <span className="type-large block font-semibold tabular-nums">{value}</span>
            <span className="mt-0.5 block text-sm text-muted">{label}</span>
          </li>
        ))}
      </ul>

      <section aria-label="Reorder list" className="mt-4 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search products" placeholder="Search name, SKU or barcode" selects={[]} />

        {items.length === 0 ? (
          isFiltered ? (
            <EmptyList icon={RefreshCw} title="No products match" text="Try another word, or clear the search.">
              <ClearFilters href={base} />
            </EmptyList>
          ) : (
            <EmptyList icon={CircleCheck} title="Nothing needs ordering" text="Every product is above its reorder point." />
          )
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  On hand
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                  Minimum
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
                  Maximum
                </th>
                <SortHeader label="Order" column="suggested" filter={filter} base={base} className="text-right" />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Supplier
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => {
                const unit = unitOf(item.unit).note;
                return (
                  <tr key={item.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <div className="flex items-center gap-3">
                        <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg" />
                        <div className="min-w-0">
                          <Link href={`${products}/${item.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                            {item.name}
                          </Link>
                          <p className="wrap-anywhere text-muted">{item.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${CELL} text-right tabular-nums`}>
                      <span className="whitespace-nowrap">
                        <span className="font-bold">{formatQuantity(item.onHand)}</span> <span className="text-muted">{unit}</span>
                      </span>
                      {Number(item.incoming) > 0 && <span className="block text-muted">{formatQuantity(item.incoming)} on the way</span>}
                      {Number(item.dailyDemand) > 0 && (
                        <span className="block text-muted">
                          Reorder at {formatQuantity(item.reorderPoint)} · {formatQuantity(item.dailyDemand)} a day, {item.leadDays} days delivery
                        </span>
                      )}
                    </td>
                    <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:hidden`}>{formatQuantity(item.minStock)}</td>
                    <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:hidden`}>
                      {item.maxStock === null ? <span className="text-muted">Not set</span> : formatQuantity(item.maxStock)}
                    </td>
                    <td className={`${CELL} text-right tabular-nums`}>
                      {item.suggested === null ? (
                        <Link href={`${products}/${item.id}`} className="font-bold text-green underline">
                          Set a maximum
                        </Link>
                      ) : Number(item.suggested) === 0 ? (
                        <span className="text-muted">Not needed</span>
                      ) : (
                        <span className="whitespace-nowrap">
                          <span className="font-bold">{formatQuantity(item.suggested)}</span> <span className="text-muted">{unit}</span>
                        </span>
                      )}
                    </td>
                    <td className={`${CELL} max-md:hidden`}>
                      {item.supplier === null ? (
                        <span className="text-muted">No supplier yet</span>
                      ) : (
                        <>
                          <span className="font-bold">{item.supplier.name}</span>
                          <span className="block text-muted tabular-nums">
                            {formatMoney(item.supplier.price, currency)} / {unit}
                            {item.supplier.deliveryDays !== null && ` · ${item.supplier.deliveryDays} days`}
                          </span>
                          {canOrder && (
                            <Link href={`${orders}?new=${item.supplier.id}`} className="font-bold text-green underline">
                              Order<span className="sr-only"> from {item.supplier.name}</span>
                            </Link>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="product" filter={filter} base={base} />
      </section>
    </>
  );
}
