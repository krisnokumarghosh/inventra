import { formatDay } from "@/lib/date";
import { CELL, ClearFilters, ListFooter } from "@/components/dashboard/list/ListPieces";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { SERIAL_STATUS, type SerialList } from "@/lib/serial";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(SERIAL_STATUS).map(([value, { label }]) => ({ value, label }))];

/** Every serial number of the product and where it is now. Newest first. */
export default function SerialsSection({ list, filter, base, timezone, dateFormat }: { list: SerialList; filter: Record<string, string>; base: string; timezone: string; dateFormat: string }) {
  const { serials, total, page, pages } = list;
  const filtered = Boolean(filter.q || filter.status);

  return (
    <section aria-label="Serial numbers" className="text-sm">
      <h2 className="mb-2 font-bold">Serial numbers</h2>
      <ListFilters filter={filter} label="Search serial numbers" placeholder="Search serial number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

      {serials.length === 0 ? (
        <div className="py-4 text-center">
          <p className="text-muted">{filtered ? "No serial number matches." : "None yet. They are entered when goods are received."}</p>
          {filtered && <ClearFilters href={base} />}
        </div>
      ) : (
        <table className="mt-3 w-full text-left">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Serial number", "Status", "Warehouse", "Changed"].map((title, index) => (
                <th key={title} scope="col" className={`${CELL} font-semibold ${index > 1 ? "max-md:hidden" : ""}`}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {serials.map((row) => (
              <tr key={row.id}>
                <td className={`${CELL} font-bold wrap-anywhere`}>{row.serial}</td>
                <td className={CELL}>
                  <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${SERIAL_STATUS[row.status].className}`}>{SERIAL_STATUS[row.status].label}</span>
                </td>
                <td className={`${CELL} wrap-anywhere max-md:hidden`}>{row.warehouse}</td>
                <td className={`${CELL} whitespace-nowrap text-muted max-md:hidden`}>{formatDay(row.updatedAt, dateFormat, timezone)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ListFooter total={total} page={page} pages={pages} noun="serial number" filter={filter} base={base} />
    </section>
  );
}
