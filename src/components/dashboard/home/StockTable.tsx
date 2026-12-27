import Link from "next/link";
import ProductImage from "@/components/dashboard/products/ProductImage";
import StockBadges from "@/components/dashboard/stock/StockBadges";
import { unitOf } from "@/lib/product";
import { formatQuantity, type StockItem } from "@/lib/stock";

const CELL = "px-4 py-2.5 max-md:px-3";

/** A short look at the stock. `base` is the address of the stock page. */
export default function StockTable({ items, base, empty }: { items: StockItem[]; base: string; empty: string }) {
  if (items.length === 0) return <p className="rounded-xl border border-line px-4 py-10 text-center text-sm text-muted">{empty}</p>;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-2xs">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-green-50">
          <tr>
            <th scope="col" className={`${CELL} font-bold`}>
              Product
            </th>
            <th scope="col" className={`${CELL} font-bold max-md:hidden`}>
              Where
            </th>
            <th scope="col" className={`${CELL} font-bold max-md:hidden`}>
              Status
            </th>
            <th scope="col" className={`${CELL} text-right font-bold`}>
              Available
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map(({ id, name, sku, image, unit, level, expiring, places, quantities }) => (
            <tr key={id} className="transition-colors duration-300 hover:bg-green-50/60">
              <td className={CELL}>
                <div className="flex items-center gap-3">
                  <ProductImage src={image} sizes="4rem" className="size-9 rounded-lg" />
                  <div className="min-w-0">
                    <Link href={`${base}/${id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                      {name}
                    </Link>
                    <p className="wrap-anywhere text-muted">{sku}</p>
                    <div className="mt-1 md:hidden">
                      <StockBadges level={level} expiring={expiring} />
                    </div>
                  </div>
                </div>
              </td>
              <td className={`${CELL} wrap-anywhere max-md:hidden`}>
                {places.length === 0 ? <span className="text-muted">Nowhere yet</span> : places[0].name}
                {places.length > 1 && <span className="text-muted"> and {places.length - 1} more</span>}
              </td>
              <td className={`${CELL} max-md:hidden`}>
                <StockBadges level={level} expiring={expiring} />
              </td>
              <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                <span className="font-bold">{formatQuantity(quantities.available)}</span> <span className="text-muted">{unitOf(unit).note}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
