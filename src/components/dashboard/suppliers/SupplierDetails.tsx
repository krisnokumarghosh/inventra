import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL } from "@/components/dashboard/list/ListPieces";
import ProductImage from "@/components/dashboard/products/ProductImage";
import { SupplierActions } from "@/components/dashboard/suppliers/SupplierActions";
import { AddSupplierProduct, SupplierPriceActions } from "@/components/dashboard/suppliers/SupplierPrices";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { formatMoney, unitOf } from "@/lib/product";
import { canEditSuppliers, deliveryText, paymentText, type SupplierDetails as Details, type SupplierPrice } from "@/lib/supplier";

const LINK = "hover:text-green hover:underline";

/** One supplier: how to reach them, what they agreed to, and what they sell. */
export default async function SupplierDetails({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const { supplier, prices, options } = await serverFetch<Details>(`/api/suppliers/${encodeURIComponent(id)}`);

  const { currency } = organization;
  const canEdit = canEditSuppliers(role);
  const archived = supplier.status === "ARCHIVED";
  const canEditPrices = canEdit && !archived;
  const base = dashboardPath(role, "suppliers");
  const products = dashboardPath(role, "products");

  const facts = [
    { label: "Contact person", value: supplier.contactName ?? "None" },
    {
      label: "Phone",
      value: supplier.phone ? (
        <a href={`tel:${supplier.phone.replace(/[^\d+]/g, "")}`} className={LINK}>
          {supplier.phone}
        </a>
      ) : (
        "None"
      ),
    },
    {
      label: "Email",
      value: supplier.email ? (
        <a href={`mailto:${supplier.email}`} className={LINK}>
          {supplier.email}
        </a>
      ) : (
        "None"
      ),
    },
    { label: "Address", value: supplier.address ?? "None" },
    { label: "Delivery time", value: deliveryText(supplier.deliveryDays) },
    { label: "Time to pay", value: paymentText(supplier.paymentDays) },
  ];

  const comparison = ({ price, rival }: SupplierPrice) => {
    if (!rival) return <span className="text-muted">No other supplier</span>;
    const difference = Number(rival.price) - Number(price);
    return (
      <>
        {difference > 0 && <span className="mb-0.5 inline-block rounded-full bg-green-100 px-2 py-0.5 font-bold text-green">Cheapest</span>}
        <span className="block wrap-anywhere text-muted">
          {difference === 0 ? "Same price" : formatMoney(rival.price, currency)} at{" "}
          <Link href={`${base}/${rival.id}`} className={`font-bold text-ink ${LINK}`}>
            {rival.name}
          </Link>
        </span>
      </>
    );
  };

  return (
    <>
      <Link href={base} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> All suppliers
      </Link>
      <DashboardPageHeader title={supplier.name} description={archived ? "Archived. It is hidden from your active suppliers." : "Active supplier"}>
        {canEdit && <SupplierActions supplier={supplier} withLabels />}
      </DashboardPageHeader>

      <section aria-label="Details" className="mt-6 text-sm">
        <dl className="grid grid-cols-3 gap-x-6 max-md:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="border-t border-line py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-bold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {supplier.note && (
          <div className="border-t border-line py-3">
            <h2 className="text-muted">Note</h2>
            <p className="whitespace-pre-line wrap-anywhere">{supplier.note}</p>
          </div>
        )}
      </section>

      <section className="mt-6 text-sm">
        <div className="flex min-h-10 items-center justify-between gap-3">
          <h2 className="font-bold">What they sell you</h2>
          {canEditPrices && <AddSupplierProduct supplierId={supplier.id} currency={currency} options={options} />}
        </div>
        {prices.length === 0 ? (
          <p className="mt-2 border-t border-line py-4 text-muted">Nothing listed yet. {canEditPrices && "Use “Add product” to enter what you buy here and the price."}</p>
        ) : (
          <table className="mt-2 w-full border-t border-line text-left">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Product
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Elsewhere
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Their price
                </th>
                {canEditPrices && (
                  <th scope="col" className={CELL}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {prices.map((row) => (
                <tr key={row.product.id}>
                  <td className={CELL}>
                    <div className="flex items-center gap-3 max-md:items-start">
                      <ProductImage src={row.product.image} sizes="4rem" className="size-11 rounded-lg" />
                      <div className="min-w-0">
                        <Link href={`${products}/${row.product.id}`} className={`font-bold wrap-anywhere ${LINK}`}>
                          {row.product.name}
                        </Link>
                        <p className="wrap-anywhere text-muted">
                          {row.product.sku}
                          {row.product.archived && " · Archived"}
                        </p>
                        <div className="mt-1 md:hidden">{comparison(row)}</div>
                      </div>
                    </div>
                  </td>
                  <td className={`${CELL} max-md:hidden`}>{comparison(row)}</td>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums max-md:align-top`}>
                    <strong>{formatMoney(row.price, currency)}</strong>
                    <span className="block text-muted">per {unitOf(row.product.unit).label.toLowerCase()}</span>
                  </td>
                  {canEditPrices && (
                    <td className={`${CELL} w-px max-md:align-top`}>
                      <SupplierPriceActions row={row} supplierId={supplier.id} supplierName={supplier.name} currency={currency} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
