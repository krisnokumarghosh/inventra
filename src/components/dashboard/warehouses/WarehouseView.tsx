import Link from "next/link";
import { ChevronLeft, MapPin } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { BinList, BinPicker } from "@/components/dashboard/warehouses/BinControls";
import type { MemberRole } from "@/generated/prisma/enums";
import { BIN_FILTER, type WarehouseBins } from "@/lib/bin";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { unitOf } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { canEditWarehouses } from "@/lib/warehouse";

/** One warehouse: its bins, and which bin each stock line is in. */
export default async function WarehouseView({ role, id, searchParams }: { role: MemberRole; id: string; searchParams: SearchParams }) {
  await requireRole(role);
  const filter = readFilter(BIN_FILTER, searchParams);
  const query = new URLSearchParams({ warehouse: id, ...Object.fromEntries(Object.entries(filter).filter(([, value]) => value)) });
  const { warehouse, bins, lines, total, page, pages } = await serverFetch<WarehouseBins>(`/api/bins?${query}`);

  const list = dashboardPath(role, "warehouses");
  const base = `${list}/${encodeURIComponent(id)}`;
  const stock = dashboardPath(role, "stock");
  const canEdit = canEditWarehouses(role) && !warehouse.archived;
  const isFiltered = Boolean(filter.q || filter.bin);

  return (
    <>
      <Link href={list} className="mb-3 inline-flex items-center gap-1 self-start text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft aria-hidden="true" className="size-4" /> All warehouses
      </Link>
      <DashboardPageHeader title={warehouse.name} description={warehouse.archived ? "Archived. Bins can no longer be changed." : "Bins, and where each product is kept."}>
        <Link href={`${stock}${listQuery({ warehouse: warehouse.id })}`} className="text-sm font-bold text-green underline">
          View stock
        </Link>
      </DashboardPageHeader>

      <BinList warehouseId={warehouse.id} bins={bins} canEdit={canEdit} />

      <section aria-label="Stock by place" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search stock"
          placeholder="Search name, SKU, batch or bin"
          selects={[{ name: "bin", label: "Bin", options: [{ value: "all", label: "All bins" }, { value: "none", label: "No bin" }, ...bins.map((bin) => ({ value: bin.id, label: bin.code }))] }]}
        />

        {lines.length === 0 ? (
          <EmptyList icon={MapPin} title={isFiltered ? "Nothing matches" : "No stock here"} text={isFiltered ? "Try another word, or clear the filters." : "Stock in this warehouse shows up here."}>
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Product" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} text-right font-semibold max-sm:hidden`}>
                  Available
                </th>
                <SortHeader label="Bin" column="bin" filter={filter} base={base} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map(({ id: lineId, product, batchNumber, binId, available, reserved, damaged, quarantined }) => {
                const others = [
                  { amount: reserved, label: "held" },
                  { amount: damaged, label: "damaged" },
                  { amount: quarantined, label: "quarantined" },
                ]
                  .filter(({ amount }) => Number(amount) > 0)
                  .map(({ amount, label }) => `${formatQuantity(amount)} ${label}`)
                  .join(", ");
                const amount = `${formatQuantity(available)} ${unitOf(product.unit).note}`;
                return (
                  <tr key={lineId}>
                    <td className={CELL}>
                      <Link href={`${stock}/${product.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                        {product.name}
                      </Link>
                      <p className="wrap-anywhere text-muted">
                        {product.sku}
                        {batchNumber && ` · Batch ${batchNumber}`}
                        <span className="sm:hidden"> · {amount}</span>
                      </p>
                    </td>
                    <td className={`${CELL} text-right tabular-nums max-sm:hidden`}>
                      <p>{amount}</p>
                      {others && <p className="text-muted">{others}</p>}
                    </td>
                    <td className={`${CELL} w-px`}>
                      {canEdit ? (
                        <BinPicker stockId={lineId} binId={binId} bins={bins} label={`Bin for ${product.name}${batchNumber && ` batch ${batchNumber}`}`} />
                      ) : (
                        (bins.find((bin) => bin.id === binId)?.code ?? <span className="text-muted">No bin</span>)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="line" filter={filter} base={base} />
      </section>
    </>
  );
}
