import type { AdjustmentKind, AdjustmentReason, MemberRole, ProductUnit, StockCondition } from "@/generated/prisma/enums";
import type { SerialOption } from "@/lib/serial";
import { quantityError } from "@/lib/stock";

/** They decide requests and cycle counts. Their own corrections never wait for approval. */
export const canApproveStock = (role: MemberRole) => role === "OWNER" || role === "ADMIN";

export const CONDITIONS: StockCondition[] = ["AVAILABLE", "DAMAGED", "QUARANTINED"];

/** Expired stock is available stock whose date has passed, so it goes by that name on screen. */
export const conditionLabel = (condition: StockCondition, expired = false) =>
  condition === "AVAILABLE" ? (expired ? "Expired" : "Available") : condition === "DAMAGED" ? "Damaged" : "Quarantined";

/** `label` is the choice in the form, `done` the line in a list. */
export const KINDS: Record<AdjustmentKind, { label: string; done: string; reasons: AdjustmentReason[] }> = {
  COUNT: { label: "Correct the count", done: "Count corrected", reasons: ["COUNT_DIFFERENCE", "TYPING_MISTAKE", "OTHER"] },
  CONDITION: { label: "Change the condition", done: "Condition changed", reasons: ["BROKEN", "NEEDS_CHECK", "PASSED_CHECK", "EXPIRED", "OTHER"] },
  REMOVAL: { label: "Remove stock", done: "Stock removed", reasons: ["BROKEN", "EXPIRED", "LOST", "STOLEN", "USED", "OTHER"] },
};

export const REASON_LABELS: Record<AdjustmentReason, string> = {
  COUNT_DIFFERENCE: "Counted a different number",
  TYPING_MISTAKE: "Typing mistake",
  BROKEN: "Broken or damaged",
  NEEDS_CHECK: "Needs a quality check",
  PASSED_CHECK: "Checked and fine",
  LOST: "Lost",
  STOLEN: "Stolen",
  EXPIRED: "Expired",
  USED: "Used by the company",
  OTHER: "Other",
};

/** One product, in one batch, in one warehouse, that can be adjusted. */
export type StockPlace = {
  id: string;
  product: { id: string; name: string; sku: string; unit: ProductUnit };
  warehouse: string;
  batchNumber: string;
  expired: boolean;
  amounts: Record<StockCondition, string>;
  /** Serial numbers of this product on record in that warehouse. A removal can name them. */
  serials: SerialOption[];
};

export type AdjustmentInput = {
  stockId: string;
  kind: string;
  /** The part of the stock that changes. */
  from: string;
  /** Only for a changed condition. */
  to: string;
  /** The number counted, or how much to move or remove. */
  quantity: string;
  reason: string;
  note: string;
  /** What the person saw on screen. When the stock is different by now, nothing is changed. */
  expected: string;
  /** Only for a removal: the serial numbers that are gone. They are optional. */
  serialIds?: string[];
};

export type AdjustmentErrors = Partial<Record<keyof AdjustmentInput, string>>;
/** A correction waiting for an owner or admin. `mine` requests cannot be approved by the reader. */
export type PendingAdjustment = { id: string; summary: string; reason: AdjustmentReason; note: string | null; requestedBy: string; mine: boolean; createdAt: string };
export type PendingAdjustments = { requests: PendingAdjustment[]; total: number };

/** `pending` means it was saved as a request, so the stock has not changed yet. */
export type AdjustResult = { success: true; pending?: boolean } | { success: false; message: string; errors?: AdjustmentErrors };

export type Adjustment = {
  id: string;
  kind: AdjustmentKind;
  reason: AdjustmentReason;
  note: string | null;
  from: StockCondition;
  to: StockCondition | null;
  quantity: string;
  product: { id: string; name: string; sku: string; image: string | null; unit: ProductUnit };
  warehouse: string;
  batchNumber: string;
  user: string;
  createdAt: string;
};

export type AdjustmentList = { adjustments: Adjustment[]; total: number; page: number; pages: number };

export const isKind = (value: string): value is AdjustmentKind => Object.hasOwn(KINDS, value);
const isCondition = (value: string): value is StockCondition => (CONDITIONS as string[]).includes(value);

/** Rules shared by the form and the API. Leave `place` out while none is chosen. */
export function adjustmentErrors(input: AdjustmentInput, place?: { unit: ProductUnit; amounts: Record<StockCondition, string> }): AdjustmentErrors {
  const { kind, from, to, reason, note } = input;
  const errors: AdjustmentErrors = {};

  if (!isKind(kind)) return { kind: "Choose what to do." };
  if (!place) return { stockId: "Choose a place." };

  if (!isCondition(from) || (kind === "COUNT" && from !== "AVAILABLE")) errors.from = "Choose a condition.";
  if (kind === "CONDITION" && !isCondition(to)) errors.to = "Choose a condition.";
  else if (kind === "CONDITION" && to === from) errors.to = "Choose a different condition.";

  const problem = quantityError(input.quantity, place.unit, kind === "COUNT");
  if (problem) errors.quantity = problem;
  else if (isCondition(from)) {
    const amount = Number(input.quantity);
    const current = Number(place.amounts[from]);
    if (kind === "COUNT" && amount === current) errors.quantity = "This is what the system already says.";
    if (kind !== "COUNT" && amount > current) errors.quantity = "This is more than there is.";
  }

  if (kind === "REMOVAL" && !problem && (input.serialIds?.length ?? 0) > Number(input.quantity)) errors.serialIds = "More serial numbers are ticked than units removed.";
  if (!(KINDS[kind].reasons as string[]).includes(reason)) errors.reason = "Choose a reason.";
  if (reason === "OTHER" && !note.trim()) errors.note = "Write what happened.";
  else if (note.trim().length > 200) errors.note = "Use 200 characters or fewer.";

  return errors;
}

export const ADJUSTMENT_FILTER = ["q", "kind", "warehouse", "sort", "dir", "page"] as const;
