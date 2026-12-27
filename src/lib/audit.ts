/** Audit history rules, shared by the page and the server. Read only: nothing here changes an entry. */

/** Every area that writes an audit entry, with the name shown in the list. */
export const AUDIT_ENTITIES = {
  product: "Products",
  category: "Categories",
  warehouse: "Warehouses",
  stock: "Stock",
  supplier: "Suppliers",
  purchaseOrder: "Purchase orders",
  transfer: "Transfers",
  salesOrder: "Sales orders",
  member: "Members",
  organization: "Organization",
  purchaseRequest: "Purchase requests",
  quotation: "Quotations",
  payment: "Supplier payments",
  report: "Reports",
  return: "Returns",
  count: "Stock counts",
  bin: "Bins",
  serial: "Serial numbers",
  role: "Roles",
} as const;

export const AUDIT_RESULTS = { succeeded: "Succeeded", refused: "Refused" } as const;

export const AUDIT_FILTER = ["q", "entity", "result", "from", "to", "dir", "page"] as const;

/** One entry as the list shows it. Times are ISO strings in UTC; the page formats them in the organization's time zone. */
export type AuditRow = {
  id: string;
  createdAt: string;
  summary: string;
  entity: string;
  success: boolean;
  user: { name: string; email: string };
};

export type AuditList = { entries: AuditRow[]; total: number; page: number; pages: number };

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar day written as YYYY-MM-DD, such as "2026-12-26". */
export function isDay(value: string) {
  const match = DAY.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** The day after a YYYY-MM-DD day, in the same format. */
export function nextDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}
