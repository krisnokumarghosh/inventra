import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import AdjustStock from "@/components/dashboard/adjustments/AdjustStock";
import AddStock from "@/components/dashboard/stock/AddStock";
import StockBadges from "@/components/dashboard/stock/StockBadges";
import type { MemberRole } from "@/generated/prisma/enums";
import { KINDS, REASON_LABELS, conditionLabel, type StockPlace } from "@/lib/adjustment";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { unitOf } from "@/lib/product";
import { canChangeStock, formatChange, formatQuantity, type Quantities, type StockDetails as Details, type StockOptions } from "@/lib/stock";
import { canEditWarehouses } from "@/lib/warehouse";

const CONDITIONS: { key: keyof Quantities; label: string }[] = [
  { key: "available", label: "Available" },
  { key: "reserved", label: "Reserved" },
  { key: "damaged", label: "Damaged" },
  { key: "quarantined", label: "Quarantined" },
  { key: "inTransit", label: "In transit" },
  { key: "expired", label: "Expired" },
];

/** One product's stock: its condition, where it is, and every change so far. */
export default async function StockDetails({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const canAdd = canChangeStock(role);
  const [{ product, level, totals, rows, movements }, options, places] = await Promise.all([
    serverFetch<Details>(`/api/stock/${encodeURIComponent(id)}`),
    canAdd ? serverFetch<StockOptions>("/api/stock/options") : null,
    canAdd ? serverFetch<StockPlace[]>(`/api/adjustments/options?product=${encodeURIComponent(id)}`) : null,
  ]);

  const unit = unitOf(product.unit).note;
  const { moment, day, dateFormat } = await organizationDates(organization.timezone);
  const minimum = Number(product.minStock) > 0 ? `Counts as low at ${formatQuantity(product.minStock)} ${unit} or less.` : "No minimum set.";

  return (
    <>
      <Link href={dashboardPath(role, "stock")} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All stock
      </Link>
      <DashboardPageHeader title={product.name} description={`${product.sku} · ${minimum}`}>
        <div className="flex flex-wrap gap-2">
          {places && places.length > 0 && <AdjustStock places={places} productId={product.id} />}
          {options && !product.archived && (
            <AddStock dateFormat={dateFormat} options={options} productId={product.id} warehousesPath={canEditWarehouses(role) ? dashboardPath(role, "warehouses") : undefined} />
          )}
        </div>
      </DashboardPageHeader>

      <div className="mt-6 flex items-center gap-4">
        <ProductImage src={product.image} sizes="6rem" className="size-16 rounded-xl" />
        <StockBadges level={level} expiring={rows.some((row) => row.expiring)} />
      </div>

      <dl className="mt-5 grid grid-cols-6 gap-3 max-lg:grid-cols-3 max-md:grid-cols-2 max-md:gap-2">
        {CONDITIONS.map(({ key, label }) => (
          <div key={key} className={`flex flex-col-reverse justify-end rounded-2xl p-4 max-md:p-3 ${key === "available" ? "bg-yellow text-on-accent" : "bg-green-50"}`}>
            <dt className={`mt-0.5 text-sm ${key === "available" ? "font-bold" : "text-muted"}`}>{label}</dt>
            <dd className="type-large font-semibold tabular-nums">
              {formatQuantity(totals[key])} <span className="text-sm font-medium">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid grid-cols-2 items-start gap-x-12 gap-y-8 text-sm max-lg:grid-cols-1">
        <section>
          <h2 className="font-bold">Where it is</h2>
          {rows.length === 0 ? (
            <p className="mt-2 border-t border-line py-4 text-muted">Nowhere yet. {canAdd ? "Use “Add opening stock” to enter what you have." : "It shows up here once your team enters it."}</p>
          ) : (
            <table className="mt-2 w-full border-t border-line text-left">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className={`${CELL} font-semibold`}>
                    Warehouse
                  </th>
                  {product.tracksExpiry && (
                    <th scope="col" className={`${CELL} font-semibold`}>
                      Batch
                    </th>
                  )}
                  <th scope="col" className={`${CELL} text-right font-semibold`}>
                    Quantity
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className={`${CELL} font-bold wrap-anywhere`}>
                      {row.warehouse}
                      {row.bin && <span className="block font-medium text-muted">Bin {row.bin}</span>}
                    </td>
                    {product.tracksExpiry && (
                      <td className={`${CELL} wrap-anywhere`}>
                        {row.batchNumber || "None"}
                        {row.expiryDate && (
                          <span className={`block ${row.expired ? "font-bold text-danger" : row.expiring ? "font-bold" : "text-muted"}`}>
                            {row.expired ? "Expired" : "Expires"} {day(row.expiryDate)}
                          </span>
                        )}
                      </td>
                    )}
                    <td className={`${CELL} text-right tabular-nums`}>
                      {CONDITIONS.filter(({ key }) => Number(row.quantities[key]) > 0).map(({ key, label }) => (
                        <span key={key} className="block whitespace-nowrap">
                          <strong>{formatQuantity(row.quantities[key])}</strong> <span className="text-muted">{label.toLowerCase()}</span>
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section>
          <h2 className="font-bold">History</h2>
          {movements.length === 0 ? (
            <p className="mt-2 border-t border-line py-4 text-muted">No changes yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line border-t border-line">
              {movements.map((movement) => (
                <li key={movement.id} className="flex justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className="font-bold wrap-anywhere">
                      {movement.type === "RETURN" ? (Number(movement.quantity) > 0 ? `Returned by a customer${movement.dispatch ? ` (from ${movement.dispatch})` : ""}` : "Sent back to the supplier") : movement.adjustment ? KINDS[movement.adjustment.kind].done : movement.delivery ? `Received (${movement.delivery})` : movement.dispatch ? `Sent to a customer (${movement.dispatch})` : movement.transfer ? `${Number(movement.quantity) > 0 ? "Transferred in" : "Transferred out"} (${movement.transfer})` : "Opening stock"} in {movement.warehouse}
                    </p>
                    {movement.adjustment && (
                      <p className="wrap-anywhere">
                        {REASON_LABELS[movement.adjustment.reason]}
                        {movement.adjustment.note && `: ${movement.adjustment.note}`}
                      </p>
                    )}
                    <p className="wrap-anywhere text-muted">
                      {movement.batchNumber && `Batch ${movement.batchNumber} · `}
                      {movement.user} · <time dateTime={movement.createdAt}>{moment(movement.createdAt)}</time>
                    </p>
                  </div>
                  <p className="shrink-0 text-right tabular-nums">
                    <strong className={Number(movement.quantity) > 0 ? "text-green" : ""}>
                      {formatChange(movement.quantity)} {unit}
                    </strong>{" "}
                    {conditionLabel(movement.condition).toLowerCase()}
                    <span className="block text-muted">Total there: {formatQuantity(movement.balance)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
          {movements.length === 50 && <p className="border-t border-line pt-3 text-muted">Only the latest 50 changes are shown.</p>}
        </section>
      </div>
    </>
  );
}
