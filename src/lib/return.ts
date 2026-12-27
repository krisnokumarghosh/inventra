import type { MemberRole, ProductUnit, ReturnStatus, StockCondition } from "@/generated/prisma/enums";
import type { SerialOption } from "@/lib/serial";
import { quantityError } from "@/lib/stock";

/*
 * Returns, both ways.
 * From customers: a return is asked for against what was sent, never more than sent minus what is already
 * returned or waiting. Stock changes only when it is inspected. Expired batches cannot go back on sale.
 * To suppliers: never more than received from that order minus already sent back, nor more than the free
 * stock. The stock leaves at once and the amount owed drops by the order price.
 * Serial numbers: the inspector may name the units a customer sent back (restocked ones are in stock again, the
 * others are marked returned). Units going back to a supplier must be named while numbers are on record.
 * Neither changes the status of the sales or purchase order.
 */

export type ReturnKind = "sales" | "purchase";

export const RETURN_KINDS: Record<ReturnKind, { label: string; party: string; order: string; description: string }> = {
  sales: { label: "From customers", party: "Customer", order: "Sales order", description: "Goods coming back from customers." },
  purchase: { label: "To suppliers", party: "Supplier", order: "Purchase order", description: "Goods going back to suppliers." },
};

const SEES: Record<ReturnKind, MemberRole[]> = {
  sales: ["OWNER", "ADMIN", "VIEWER", "SALES_MANAGER", "WAREHOUSE_MANAGER"],
  purchase: ["OWNER", "ADMIN", "VIEWER", "PROCUREMENT_OFFICER", "WAREHOUSE_MANAGER"],
};
const CREATES: Record<ReturnKind, MemberRole[]> = {
  sales: ["OWNER", "ADMIN", "SALES_MANAGER", "WAREHOUSE_MANAGER"],
  purchase: ["OWNER", "ADMIN", "PROCUREMENT_OFFICER", "WAREHOUSE_MANAGER"],
};
const INSPECTORS: MemberRole[] = ["OWNER", "ADMIN", "WAREHOUSE_MANAGER"];

export const kindsFor = (role: MemberRole) => (Object.keys(SEES) as ReturnKind[]).filter((kind) => SEES[kind].includes(role));
export const canCreateReturn = (kind: ReturnKind, role: MemberRole) => CREATES[kind].includes(role);
export const canInspectReturns = (role: MemberRole) => INSPECTORS.includes(role);

/** "SR-0003" came back from a customer, "RTV-0003" went back to a supplier. */
export const returnCode = (kind: ReturnKind, number: number) => `${kind === "sales" ? "SR" : "RTV"}-${String(number).padStart(4, "0")}`;

export const RETURN_STATUS: Record<ReturnStatus, { label: string; className: string }> = {
  REQUESTED: { label: "Waiting for inspection", className: "bg-mist text-ink" },
  COMPLETED: { label: "Completed", className: "bg-green-100 text-green" },
  REJECTED: { label: "Rejected", className: "bg-danger-100 text-danger" },
};

export const DISPOSITIONS: { value: StockCondition; label: string }[] = [
  { value: "AVAILABLE", label: "Restock as available" },
  { value: "QUARANTINED", label: "Quarantine" },
  { value: "DAMAGED", label: "Damaged" },
];

export type ReturnList = {
  kind: ReturnKind;
  /** Returns to suppliers have no steps: they are always "COMPLETED". */
  items: { id: string; number: number; orderNumber: number; party: string; status: ReturnStatus; createdAt: string; lines: number }[];
  total: number;
  page: number;
  pages: number;
};

/** Something that can be returned. Lines of one `group` share the limit `groupMax`. */
export type ReturnableLine = {
  key: string;
  product: string;
  sku: string;
  unit: ProductUnit;
  note: string;
  max: string;
  group: string;
  groupMax: string;
  /** Only for goods going to a supplier with serial numbers on record. Lines with the same `serials.key` share them. */
  serials?: { key: string; warehouse: string; options: SerialOption[] };
};
export type ReturnableOrder = { id: string; number: number; party: string; lines: ReturnableLine[] };

export type ReturnInput = { kind: string; orderId: string; reason: string; lines: { key: string; quantity: string }[]; serialIds?: string[] };
export type ReturnErrors = { orderId?: string; reason?: string; lines?: string; line?: Record<string, string>; serials?: string };

/** The serial numbers to name, by product and warehouse, with how many of each. */
export function serialsNeeded(lines: ReturnInput["lines"], order: ReturnableOrder | undefined) {
  const wanted = new Map<string, NonNullable<ReturnableLine["serials"]> & { product: string; quantity: number; needed: number }>();
  for (const { key, quantity } of lines) {
    const found = order?.lines.find((option) => option.key === key);
    const amount = Math.floor(Number(quantity));
    if (!found?.serials || !(amount > 0)) continue;
    const total = (wanted.get(found.serials.key)?.quantity ?? 0) + amount;
    wanted.set(found.serials.key, { ...found.serials, product: found.product, quantity: total, needed: Math.min(total, found.serials.options.length) });
  }
  return [...wanted.values()];
}

/** Rules shared by the form and the API. An empty quantity leaves that line out. Leave `order` out while none is chosen. */
export function returnErrors({ reason, lines, serialIds = [] }: ReturnInput, order: ReturnableOrder | undefined): ReturnErrors {
  const errors: ReturnErrors = {};
  if (!order) errors.orderId = "Choose an order.";
  if (!reason.trim()) errors.reason = "Say why it is coming back.";
  else if (reason.length > 500) errors.reason = "Use 500 characters or fewer.";
  if (!order) return errors;

  const line: Record<string, string> = {};
  const used = new Map<string, number>();
  const seen = new Set<string>();
  for (const { key, quantity } of lines) {
    if (!quantity) continue;
    const found = order.lines.find((option) => option.key === key);
    if (!found || seen.has(key)) {
      line[key] = "This can no longer be returned. Close and try again.";
      continue;
    }
    seen.add(key);
    // Added up in thousandths, so decimals stay exact.
    const total = (used.get(found.group) ?? 0) + Math.round(Number(quantity) * 1000);
    used.set(found.group, total);
    const problem =
      quantityError(quantity, found.unit) ??
      (Number(quantity) > Number(found.max) ? `At most ${found.max}.` : total > Math.round(Number(found.groupMax) * 1000) ? `Together at most ${found.groupMax} can go back.` : undefined);
    if (problem) line[key] = problem;
  }
  if (Object.keys(line).length > 0) errors.line = line;
  else if (seen.size === 0) errors.lines = "Enter a quantity for at least one product.";
  else {
    let named = 0;
    for (const { product, warehouse, options, needed } of serialsNeeded(lines, order)) {
      const count = options.filter(({ id }) => serialIds.includes(id)).length;
      named += count;
      if (count !== needed) errors.serials = `Choose ${needed} serial ${needed === 1 ? "number" : "numbers"} for ${product} from ${warehouse}.`;
    }
    if (named !== serialIds.length) errors.serials ??= "A chosen serial number can no longer be returned. Close and try again.";
  }
  return errors;
}

export type ReturnDetails = {
  kind: ReturnKind;
  number: number;
  orderNumber: number;
  party: string;
  reason: string;
  status: ReturnStatus;
  createdBy: string;
  createdAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  /** What the supplier no longer charges. Null when the role may not see cost prices, and for customer returns. */
  total: string | null;
  items: {
    id: string;
    product: string;
    sku: string;
    unit: ProductUnit;
    quantity: string;
    condition: StockCondition | null;
    warehouse: string;
    batchNumber: string;
    value: string | null;
    /** While waiting for inspection: the batches it was sent from and could come back to. */
    batches: { batchNumber: string; expiryDate: string | null; expired: boolean; quantity: string }[];
    /** While waiting for inspection: sold serial numbers of this product from that warehouse. */
    serials: SerialOption[];
  }[];
};

export type InspectLine = { id: string; disposition: string; batch: string; serialIds?: string[] };
export type ReturnDecision = { action: "complete" | "reject"; lines?: InspectLine[] };
export type SaveReturnResult = { success: true; id: string } | { success: false; message: string; errors?: ReturnErrors };

export const RETURN_FILTER = ["view", "q", "status", "sort", "dir", "page"] as const;
