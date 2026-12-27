import type { CountStatus, MemberRole, ProductUnit } from "@/generated/prisma/enums";

/** Who can start a count, enter numbers, send it in and cancel it. Only an owner or admin approves. */
export const COUNT_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "INVENTORY_MANAGER", "WAREHOUSE_MANAGER"];
export const canCountStock = (role: MemberRole) => COUNT_EDITORS.includes(role);

export const countCode = (number: number) => `CC-${String(number).padStart(4, "0")}`;

export const COUNT_STATUS_LABELS: Record<CountStatus, string> = { OPEN: "Counting", SUBMITTED: "Waiting for approval", APPROVED: "Approved", CANCELLED: "Cancelled" };
export const isCountStatus = (value: string): value is CountStatus => Object.hasOwn(COUNT_STATUS_LABELS, value);

export const COUNT_ACTIONS = ["save", "submit", "approve", "cancel"] as const;
export type CountAction = (typeof COUNT_ACTIONS)[number];

/** What was typed for one line. Empty means not counted. */
export type CountEntry = { id: string; counted: string };

export type CountSummary = { id: string; number: number; status: CountStatus; warehouse: string; createdBy: string; createdAt: string; lines: number };
export type CountList = { counts: CountSummary[]; total: number; page: number; pages: number };

export type CountLine = {
  id: string;
  product: { name: string; sku: string; unit: ProductUnit };
  batchNumber: string;
  bin: string | null;
  /** Available when the count began. */
  expected: string;
  counted: string | null;
  /** Held for orders right now, so not part of what is counted. */
  reserved: string;
};
export type CountDetails = Omit<CountSummary, "lines"> & { closedAt: string | null; lines: CountLine[] };

export type CountResult = { success: true; id?: string } | { success: false; message: string; errors?: Record<string, string> };

export const COUNT_FILTER = ["q", "status", "warehouse", "sort", "dir", "page"] as const;
