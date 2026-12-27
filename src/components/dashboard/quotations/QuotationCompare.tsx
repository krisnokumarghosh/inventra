"use client";

import { formatDay } from "@/lib/date";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Scale } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field from "@/components/ui/Field";
import { CELL, EmptyList } from "@/components/dashboard/list/ListPieces";
import { formatMoney, unitOf } from "@/lib/product";
import { QUOTATION_STATUS, quotationCode, type QuotationComparison as Comparison, type QuotationOptions } from "@/lib/quotation";

type Props = {
  /** Where the quotation pages are, such as "/dashboard/owner/quotations". */
  base: string;
  currency: string;
  dateFormat: string;
  products: QuotationOptions["products"];
  comparison: Comparison | null;
};

/** Pick a product and see what every quotation offers for it. Open, unexpired offers come first, cheapest first. */
export default function QuotationCompare({ base, currency, dateFormat, products, comparison }: Props) {
  const router = useRouter();

  return (
    <section aria-label="Price comparison" className="mt-6 flex flex-1 flex-col">
      <div className="max-w-md">
        <Field compact name="product" label="Product">
          <Dropdown
            compact
            name="product"
            label="Product"
            value={comparison?.product.id ?? ""}
            placeholder="Choose a product"
            searchPlaceholder="Search products"
            options={products.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
            onChange={(id) => router.replace(`${base}?view=compare&product=${encodeURIComponent(id)}`, { scroll: false })}
          />
        </Field>
      </div>

      {products.length === 0 ? (
        <EmptyList icon={Scale} title="No products yet" text="Add products first, then record quotations that price them." />
      ) : !comparison ? (
        <EmptyList icon={Scale} title="Choose a product" text="You will see each quotation’s unit price for it here." />
      ) : comparison.rows.length === 0 ? (
        <EmptyList icon={Scale} title="No quotation includes this product" text="Record a quotation that prices it, and it will appear here." />
      ) : (
        <>
          <p className="mt-4 text-sm text-muted">
            Unit price per {unitOf(comparison.product.unit).label.toLowerCase()} for {comparison.product.name}. Open, unexpired offers come first, cheapest first.
          </p>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Quotation
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Supplier
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Valid until
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Unit price
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.rows.map((row) => {
                const status = QUOTATION_STATUS[row.status];
                return (
                  <tr key={row.id} className={row.cheapest ? "bg-green-50/60" : undefined}>
                    <td className={CELL}>
                      <Link href={`${base}/${row.id}`} className="font-bold whitespace-nowrap hover:text-green hover:underline">
                        {quotationCode(row.number)}
                      </Link>
                      {row.cheapest && <p className="font-bold text-green">Cheapest open offer</p>}
                      <p className="wrap-anywhere md:hidden">{row.supplier}</p>
                    </td>
                    <td className={`${CELL} wrap-anywhere max-md:hidden`}>{row.supplier}</td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{row.validUntil ? formatDay(row.validUntil, dateFormat) : <span className="text-muted">Not set</span>}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                      {row.status === "OPEN" && row.expired && <p className="text-danger">Expired</p>}
                    </td>
                    <td className={`${CELL} text-right font-bold whitespace-nowrap tabular-nums`}>{formatMoney(row.unitPrice, currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
