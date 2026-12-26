/** Shared by the page, the API and the CSV file, so they cannot disagree about what a report contains. */
export const REPORT_KINDS = ["stock", "purchase-orders", "sales-orders"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const REPORT_LABELS: Record<ReportKind, string> = {
  stock: "Current stock",
  "purchase-orders": "Purchase orders",
  "sales-orders": "Sales orders",
};

/** Most rows a CSV file or a print view can hold. The screen is paged, so it is not affected. */
export const EXPORT_LIMIT = 10_000;

export const REPORT_FILTER = ["type", "from", "to", "page", "view"] as const;

export type DateRange = { from: string; to: string };

const isDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/**
 * The dates asked for, as "2026-12-01" to "2026-12-26". A missing start is the first day of the month, a missing end is today.
 * Dates are days in the organization's time zone, so `today` must already be that day.
 */
export const defaultRange = (today: string): DateRange => ({ from: `${today.slice(0, 8)}01`, to: today });

export function readRange(from: string | null, to: string | null, today: string): DateRange | { error: string } {
  const start = from || defaultRange(today).from;
  const end = to || today;
  if (!isDay(start) || !isDay(end)) return { error: "Enter both dates as day, month and year." };
  if (start > end) return { error: "The start date must be on or before the end date." };
  return { from: start, to: end };
}

/** Stock: one line per product and warehouse. Quantities are text, so no decimals are lost. */
export type StockRow = {
  product: string;
  sku: string;
  unit: string;
  warehouse: string;
  available: string;
  reserved: string;
  damaged: string;
  quarantined: string;
  inTransit: string;
  expired: string;
};

export type PurchaseRow = {
  id: string;
  number: number;
  supplier: string;
  status: string;
  orderedOn: string;
  expectedOn: string | null;
  lines: number;
  /** Money as text, rounded per line, like the order list. */
  total: string;
};

export type SalesRow = {
  id: string;
  number: number;
  customer: string;
  warehouse: string;
  status: string;
  orderedOn: string;
  dueOn: string | null;
  lines: number;
  total: string;
};

export type ReportCounts = { total: number; page: number; pages: number; capped: boolean };

export type ReportResult =
  | ({ kind: "stock"; rows: StockRow[] } & ReportCounts)
  | ({ kind: "purchase-orders"; rows: PurchaseRow[] } & ReportCounts)
  | ({ kind: "sales-orders"; rows: SalesRow[] } & ReportCounts);

/** A CSV cell. Text is checked for spreadsheet formulas; numbers are numbers we computed, so they are written as they are. */
export type CsvCell = string | number | null;

/** Text that a spreadsheet would run as a formula gets a leading apostrophe, so it is shown as text. */
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: CsvCell) {
  if (value === null) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";

  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180 lines, CRLF ends, with a byte-order mark so spreadsheets read accented names correctly. */
export function toCsv(header: string[], rows: CsvCell[][]) {
  return `\uFEFF${[header, ...rows].map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
}

/** Quantities and money come from the database as text. This turns one into a number for the CSV file. */
export const numberOf = (value: string) => Number(value);

export const CSV_HEADERS: Record<ReportKind, string[]> = {
  stock: ["Product", "SKU", "Unit", "Warehouse", "Available", "Reserved", "Damaged", "Quarantined", "In transit", "Expired"],
  "purchase-orders": ["Order", "Supplier", "Status", "Order date", "Expected date", "Products", "Total"],
  "sales-orders": ["Order", "Customer", "Warehouse", "Status", "Order date", "Due date", "Products", "Total"],
};

export function csvRows(result: ReportResult): CsvCell[][] {
  if (result.kind === "stock") {
    return result.rows.map((row) => [
      row.product,
      row.sku,
      row.unit,
      row.warehouse,
      numberOf(row.available),
      numberOf(row.reserved),
      numberOf(row.damaged),
      numberOf(row.quarantined),
      numberOf(row.inTransit),
      numberOf(row.expired),
    ]);
  }
  if (result.kind === "purchase-orders") {
    return result.rows.map((row) => [`PO-${String(row.number).padStart(4, "0")}`, row.supplier, row.status, row.orderedOn, row.expectedOn, row.lines, numberOf(row.total)]);
  }
  return result.rows.map((row) => [`SO-${String(row.number).padStart(4, "0")}`, row.customer, row.warehouse, row.status, row.orderedOn, row.dueOn, row.lines, numberOf(row.total)]);
}

/** The file name for a download, such as "purchase-orders_2026-12-01_2026-12-26.csv". */
export function csvFileName(kind: ReportKind, range: DateRange | null, today: string) {
  return range ? `${kind}_${range.from}_${range.to}.csv` : `${kind}_${today}.csv`;
}
