import { CELL } from "@/components/dashboard/list/ListPieces";
import type { ProductUnit } from "@/generated/prisma/enums";
import { formatMoney, unitOf } from "@/lib/product";
import { REPORT_LABELS, type ReportResult } from "@/lib/report";
import { ORDER_STATUS, orderCode } from "@/lib/purchase-order";
import { SALES_STATUS, salesCode } from "@/lib/sales-order";
import { formatQuantity } from "@/lib/stock";

const HEAD = `${CELL} font-semibold`;
const NUMBER = `${CELL} text-right font-medium whitespace-nowrap tabular-nums`;
const PILL = "inline-block rounded-full px-2 py-0.5 font-bold print:bg-transparent print:text-black print:border print:border-black";

/** The report as a table. It scrolls sideways on a phone rather than hiding columns, so printing shows everything. */
export default function ReportTable({ result, currency, day }: { result: ReportResult; currency: string; day: (value: string) => string }) {
  const caption = <caption className="sr-only">{REPORT_LABELS[result.kind]}</caption>;

  if (result.kind === "stock") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm print:text-black">
          {caption}
          <thead className="border-b border-line text-muted print:text-black">
            <tr>
              <th scope="col" className={HEAD}>Product</th>
              <th scope="col" className={HEAD}>Warehouse</th>
              <th scope="col" className={`${HEAD} text-right`}>Available</th>
              <th scope="col" className={`${HEAD} text-right`}>Reserved</th>
              <th scope="col" className={`${HEAD} text-right`}>Damaged</th>
              <th scope="col" className={`${HEAD} text-right`}>Quarantined</th>
              <th scope="col" className={`${HEAD} text-right`}>In transit</th>
              <th scope="col" className={`${HEAD} text-right`}>Expired</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.rows.map((row) => (
              <tr key={`${row.sku}-${row.warehouse}`}>
                <td className={CELL}>
                  <p className="font-bold">{row.product}</p>
                  <p className="text-muted">
                    {row.sku} · {unitOf(row.unit as ProductUnit).label}
                  </p>
                </td>
                <td className={`${CELL} wrap-anywhere`}>{row.warehouse}</td>
                <td className={NUMBER}>{formatQuantity(row.available)}</td>
                <td className={NUMBER}>{formatQuantity(row.reserved)}</td>
                <td className={NUMBER}>{formatQuantity(row.damaged)}</td>
                <td className={NUMBER}>{formatQuantity(row.quarantined)}</td>
                <td className={NUMBER}>{formatQuantity(row.inTransit)}</td>
                <td className={NUMBER}>{formatQuantity(row.expired)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (result.kind === "purchase-orders") {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm print:text-black">
          {caption}
          <thead className="border-b border-line text-muted print:text-black">
            <tr>
              <th scope="col" className={HEAD}>Order</th>
              <th scope="col" className={HEAD}>Supplier</th>
              <th scope="col" className={HEAD}>Status</th>
              <th scope="col" className={HEAD}>Ordered</th>
              <th scope="col" className={HEAD}>Expected</th>
              <th scope="col" className={`${HEAD} text-right`}>Products</th>
              <th scope="col" className={`${HEAD} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.rows.map((row) => (
              <tr key={row.id}>
                <td className={`${CELL} font-bold whitespace-nowrap`}>{orderCode(row.number)}</td>
                <td className={`${CELL} wrap-anywhere`}>{row.supplier}</td>
                <td className={CELL}>
                  <span className={`${PILL} ${ORDER_STATUS[row.status as keyof typeof ORDER_STATUS].className}`}>{ORDER_STATUS[row.status as keyof typeof ORDER_STATUS].label}</span>
                </td>
                <td className={`${CELL} whitespace-nowrap`}>{day(row.orderedOn)}</td>
                <td className={`${CELL} whitespace-nowrap`}>{row.expectedOn ? day(row.expectedOn) : <span className="text-muted">Not set</span>}</td>
                <td className={NUMBER}>{row.lines}</td>
                <td className={NUMBER}>{formatMoney(row.total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm print:text-black">
        {caption}
        <thead className="border-b border-line text-muted print:text-black">
          <tr>
            <th scope="col" className={HEAD}>Order</th>
            <th scope="col" className={HEAD}>Customer</th>
            <th scope="col" className={HEAD}>Warehouse</th>
            <th scope="col" className={HEAD}>Status</th>
            <th scope="col" className={HEAD}>Ordered</th>
            <th scope="col" className={HEAD}>Due</th>
            <th scope="col" className={`${HEAD} text-right`}>Products</th>
            <th scope="col" className={`${HEAD} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {result.rows.map((row) => (
            <tr key={row.id}>
              <td className={`${CELL} font-bold whitespace-nowrap`}>{salesCode(row.number)}</td>
              <td className={`${CELL} wrap-anywhere`}>{row.customer}</td>
              <td className={`${CELL} wrap-anywhere`}>{row.warehouse}</td>
              <td className={CELL}>
                <span className={`${PILL} ${SALES_STATUS[row.status as keyof typeof SALES_STATUS].className}`}>{SALES_STATUS[row.status as keyof typeof SALES_STATUS].label}</span>
              </td>
              <td className={`${CELL} whitespace-nowrap`}>{day(row.orderedOn)}</td>
              <td className={`${CELL} whitespace-nowrap`}>{row.dueOn ? day(row.dueOn) : <span className="text-muted">Not set</span>}</td>
              <td className={NUMBER}>{row.lines}</td>
              <td className={NUMBER}>{formatMoney(row.total, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
