import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import AdjustStock from "@/components/dashboard/adjustments/AdjustStock";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import PendingRequests from "@/components/dashboard/adjustments/PendingRequests";
import ProductImage from "@/components/dashboard/products/ProductImage";
import type { AdjustmentKind, MemberRole } from "@/generated/prisma/enums";
import { ADJUSTMENT_FILTER, KINDS, REASON_LABELS, canApproveStock, conditionLabel, type AdjustmentList, type PendingAdjustments, type StockPlace } from "@/lib/adjustment";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { unitOf } from "@/lib/product";
import { canChangeStock, formatChange, formatQuantity, type StockOptions } from "@/lib/stock";

const KIND_OPTIONS = [{ value: "all", label: "All changes" }, ...(Object.keys(KINDS) as AdjustmentKind[]).map((value) => ({ value, label: KINDS[value].done }))];

export default async function AdjustmentsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(ADJUSTMENT_FILTER, searchParams);
  const [{ adjustments, total, page, pages }, { warehouses }, places, pending] = await Promise.all([
    serverFetch<AdjustmentList>(`/api/adjustments${listQuery(filter)}`),
    serverFetch<StockOptions>("/api/stock/options"),
    canChangeStock(role) ? serverFetch<StockPlace[]>("/api/adjustments/options") : null,
    serverFetch<PendingAdjustments>("/api/adjustments/requests"),
  ]);

  const base = dashboardPath(role, "adjustments");
  const stock = dashboardPath(role, "stock");
  const isFiltered = Boolean(filter.q || filter.kind || filter.warehouse);
  const { moment } = await organizationDates(organization.timezone);

  return (
    <>
      <DashboardPageHeader title="Adjustments" description="Every correction to your stock, and why.">
        {places && <AdjustStock places={places} main />}
      </DashboardPageHeader>

      {pending.total > 0 && <PendingRequests {...pending} dates={pending.requests.map(({ createdAt }) => moment(createdAt))} canDecide={canApproveStock(role)} />}

      <section aria-label="Adjustment list" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search adjustments"
          placeholder="Search name, SKU or barcode"
          selects={[
            { name: "kind", label: "Kind of change", options: KIND_OPTIONS },
            { name: "warehouse", label: "Warehouse", options: [{ value: "all", label: "All warehouses" }, ...warehouses.map(({ id, name }) => ({ value: id, label: name }))] },
          ]}
        />

        {adjustments.length === 0 ? (
          <EmptyList
            icon={SlidersHorizontal}
            title={isFiltered ? "Nothing matches" : "No adjustments yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Corrections, damaged items and removed stock show up here."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Product
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  What happened
                </th>
                <SortHeader label="When" column="date" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Change
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {adjustments.map(({ id, kind, reason, note, from, to, quantity, product, warehouse, batchNumber, user, createdAt }) => {
                const what = (
                  <>
                    <p className="font-bold">{KINDS[kind].done}</p>
                    <p className="wrap-anywhere text-muted">
                      {REASON_LABELS[reason]}
                      {note && `: ${note}`}
                    </p>
                  </>
                );
                const when = (
                  <>
                    <time dateTime={createdAt}>{moment(createdAt)}</time>
                    <p className="wrap-anywhere text-muted">{user}</p>
                  </>
                );
                return (
                  <tr key={id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <div className="flex items-center gap-3 max-md:items-start">
                        <ProductImage src={product.image} sizes="4rem" className="size-11 rounded-lg" />
                        <div className="min-w-0">
                          <Link href={`${stock}/${product.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                            {product.name}
                          </Link>
                          <p className="wrap-anywhere text-muted">
                            {warehouse}
                            {batchNumber && ` · Batch ${batchNumber}`}
                          </p>
                          <div className="mt-1.5 space-y-1.5 md:hidden">
                            <div>{what}</div>
                            <div>{when}</div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={`${CELL} max-md:hidden`}>{what}</td>
                    <td className={`${CELL} max-md:hidden`}>{when}</td>
                    <td className={`${CELL} text-right tabular-nums max-md:align-top`}>
                      <p className="whitespace-nowrap">
                        <strong>{to ? formatQuantity(quantity) : formatChange(quantity)}</strong> <span className="text-muted">{unitOf(product.unit).note}</span>
                      </p>
                      <p className="text-muted">{to ? `${conditionLabel(from)} → ${conditionLabel(to)}` : conditionLabel(from)}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="adjustment" filter={filter} base={base} />
      </section>
    </>
  );
}
