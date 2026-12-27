import Link from "next/link";
import { Boxes } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import AddStock from "@/components/dashboard/stock/AddStock";
import StockBadges from "@/components/dashboard/stock/StockBadges";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { categoryOptions, unitOf, type Category } from "@/lib/product";
import { EXPIRY_WARNING_DAYS, STOCK_FILTER, canChangeStock, formatQuantity, type Quantities, type StockList, type StockOptions } from "@/lib/stock";
import { canEditWarehouses } from "@/lib/warehouse";

/** What cannot be sold, only mentioned when there is some. */
const SET_ASIDE: [keyof Quantities, string][] = [
  ["reserved", "reserved"],
  ["damaged", "damaged"],
  ["quarantined", "quarantined"],
  ["inTransit", "in transit"],
  ["expired", "expired"],
];

export default async function StockPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const { dateFormat } = await organizationDates(organization.timezone);
  const filter = readFilter(STOCK_FILTER, searchParams);
  const [{ items, total, page, pages, counts }, options, categories] = await Promise.all([
    serverFetch<StockList>(`/api/stock${listQuery(filter)}`),
    serverFetch<StockOptions>("/api/stock/options"),
    serverFetch<Category[]>("/api/categories"),
  ]);

  const base = dashboardPath(role, "stock");
  const canAdd = canChangeStock(role);
  const isFiltered = Boolean(filter.q || filter.category || filter.warehouse || filter.level);
  const tiles = [
    { level: "in", label: "In stock", value: counts.inStock },
    { level: "low", label: "Running low", value: counts.low },
    { level: "out", label: "Out of stock", value: counts.out },
    { level: "expiring", label: `Expire within ${EXPIRY_WARNING_DAYS} days`, value: counts.expiring },
  ];

  return (
    <>
      <DashboardPageHeader title="Stock" description="How much you have, and where it is.">
        {canAdd && <AddStock dateFormat={dateFormat} options={options} warehousesPath={canEditWarehouses(role) ? dashboardPath(role, "warehouses") : undefined} />}
      </DashboardPageHeader>

      <ul className="mt-6 grid grid-cols-4 gap-3 max-md:grid-cols-2 max-md:gap-2">
        {tiles.map(({ level, label, value }) => {
          const active = filter.level === level;
          return (
            <li key={level}>
              <Link
                href={base + listQuery({ ...filter, level: active ? "" : level, page: "" })}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={`block h-full rounded-2xl p-4 transition-colors duration-300 max-md:p-3 ${active ? "bg-yellow text-on-accent" : "bg-green-50 hover:bg-green-100"}`}
              >
                <span className="type-large block font-semibold tabular-nums">{value}</span>
                <span className={`mt-0.5 block text-sm ${active ? "font-bold" : "text-muted"}`}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-label="Stock list" className="mt-4 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search stock"
          placeholder="Search name, SKU or barcode"
          selects={[
            { name: "category", label: "Category", options: [{ value: "all", label: "All categories" }, ...categoryOptions(categories)] },
            { name: "warehouse", label: "Warehouse", options: [{ value: "all", label: "All warehouses" }, ...options.warehouses.map(({ id, name }) => ({ value: id, label: name }))] },
          ]}
        />

        {items.length === 0 ? (
          <EmptyList
            icon={Boxes}
            title={isFiltered ? "Nothing matches" : "No products yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Stock belongs to a product. Once your team adds products, they show up here."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Where
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Status
                </th>
                <SortHeader label="Available" column="available" filter={filter} base={base} className="text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => {
                const unit = unitOf(item.unit).note;
                const aside = SET_ASIDE.filter(([key]) => Number(item.quantities[key]) > 0);
                return (
                  <tr key={item.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <div className="flex items-center gap-3">
                        <ProductImage src={item.image} sizes="4rem" className="size-11 rounded-lg" />
                        <div className="min-w-0">
                          <Link href={`${base}/${item.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                            {item.name}
                          </Link>
                          <p className="wrap-anywhere text-muted">{item.sku}</p>
                          <div className="mt-1 md:hidden">
                            <StockBadges level={item.level} expiring={item.expiring} />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={`${CELL} max-md:hidden`}>
                      {item.places.length === 0 ? (
                        <span className="text-muted">Nowhere yet</span>
                      ) : (
                        <ul>
                          {item.places.slice(0, 2).map((place) => (
                            <li key={place.name} className="wrap-anywhere">
                              {place.name} <span className="text-muted tabular-nums">{formatQuantity(place.available)}</span>
                              {place.bins.length > 0 && <span className="block text-muted">Bin {place.bins.join(", ")}</span>}
                            </li>
                          ))}
                          {item.places.length > 2 && <li className="text-muted">and {item.places.length - 2} more</li>}
                        </ul>
                      )}
                    </td>
                    <td className={`${CELL} max-md:hidden`}>
                      <StockBadges level={item.level} expiring={item.expiring} />
                    </td>
                    <td className={`${CELL} text-right tabular-nums`}>
                      <span className="whitespace-nowrap">
                        <span className="font-bold">{formatQuantity(item.quantities.available)}</span> <span className="text-muted">{unit}</span>
                      </span>
                      {aside.map(([key, label]) => (
                        <span key={key} className="block text-muted">
                          {formatQuantity(item.quantities[key])} {label}
                        </span>
                      ))}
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
