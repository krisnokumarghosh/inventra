import type { MemberRole, ProductUnit, TransferStatus } from "@/generated/prisma/enums";
import { thousandths } from "@/lib/receiving";
import type { SerialOption } from "@/lib/serial";
import { quantityError } from "@/lib/stock";

/** Who may request, send, receive, cancel and close. */
export const TRANSFER_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "INVENTORY_MANAGER", "WAREHOUSE_MANAGER"];
export const canMoveStock = (role: MemberRole) => TRANSFER_EDITORS.includes(role);

/** Approving is a second pair of eyes on a warehouse's request. */
export const TRANSFER_APPROVERS: MemberRole[] = ["OWNER", "ADMIN", "INVENTORY_MANAGER"];
export const canApproveTransfers = (role: MemberRole) => TRANSFER_APPROVERS.includes(role);

export const MAX_TRANSFER_LINES = 100;

export const TRANSFER_STATUS: Record<TransferStatus, { label: string; className: string }> = {
  REQUESTED: { label: "Requested", className: "bg-mist text-ink" },
  APPROVED: { label: "Approved", className: "bg-yellow-100 text-ink" },
  IN_TRANSIT: { label: "In transit", className: "bg-yellow text-on-accent" },
  PARTIALLY_RECEIVED: { label: "Partly received", className: "bg-lime-100 text-lime-700" },
  RECEIVED: { label: "Received", className: "bg-green-100 text-green" },
  REJECTED: { label: "Rejected", className: "bg-danger-100 text-danger" },
  CANCELLED: { label: "Cancelled", className: "bg-danger-100 text-danger" },
};

export type TransferAction = "approve" | "reject" | "cancel" | "send" | "receive" | "close";

/** From which statuses each action is possible, and who may do it. */
export const TRANSFER_ACTIONS: Record<TransferAction, { from: TransferStatus[]; allowed: (role: MemberRole) => boolean; done: string }> = {
  approve: { from: ["REQUESTED"], allowed: canApproveTransfers, done: "Approved" },
  reject: { from: ["REQUESTED"], allowed: canApproveTransfers, done: "Rejected" },
  cancel: { from: ["REQUESTED", "APPROVED"], allowed: canMoveStock, done: "Cancelled" },
  send: { from: ["APPROVED"], allowed: canMoveStock, done: "Sent" },
  receive: { from: ["IN_TRANSIT", "PARTIALLY_RECEIVED"], allowed: canMoveStock, done: "Received" },
  close: { from: ["IN_TRANSIT", "PARTIALLY_RECEIVED"], allowed: canMoveStock, done: "Closed" },
};

/** 3 is shown as "TR-0003". */
export const transferCode = (number: number) => `TR-${String(number).padStart(4, "0")}`;

export type TransferList = {
  transfers: { id: string; number: number; from: string; to: string; status: TransferStatus; products: number; createdAt: string }[];
  total: number;
  page: number;
  pages: number;
};

export type TransferItem = {
  id: string;
  productId: string;
  name: string;
  sku: string;
  image: string | null;
  unit: ProductUnit;
  batchNumber: string;
  expiryDate: string | null;
  quantity: string;
  received: string;
  damaged: string;
  missing: string;
  /** Still on the road, or waiting to be sent. */
  remaining: string;
};

export type TransferDetails = {
  transfer: { id: string; number: number; from: string; to: string; status: TransferStatus; note: string | null; requestedBy: string; createdAt: string };
  items: TransferItem[];
  /** While goods are on the way: serial numbers on record at the sending warehouse, per product. */
  serials: { productId: string; product: string; options: SerialOption[] }[];
  history: { id: string; summary: string; user: string; createdAt: string }[];
};

export type TransferOptions = {
  warehouses: { id: string; name: string }[];
  /** Stock that can be sent: available and not expired. */
  stock: { id: string; warehouseId: string; name: string; sku: string; unit: ProductUnit; batchNumber: string; available: string }[];
};

export type TransferInput = { fromId: string; toId: string; note: string; lines: { stockId: string; quantity: string }[] };
export type TransferErrors = { fromId?: string; toId?: string; note?: string; lines?: string; line?: Record<string, string> };
export type CreateTransferResult = { success: true; id: string } | { success: false; message: string; errors?: TransferErrors };

/** `expected` is what was still on the road on screen, so a double click cannot book the same goods twice. */
export type ArrivalLine = { itemId: string; quantity: string; damaged: string; expected: string };
export type TransferActionInput = { action: TransferAction; lines?: ArrivalLine[]; serialIds?: string[] };
export type TransferActionResult = { success: true } | { success: false; message: string; errors?: Record<string, string> };

/**
 * Serial numbers move to the receiving warehouse when their units arrive: the receiver names them.
 * As many as arrived, or all that are on record when there are fewer.
 */
export function serialsArriving(lines: ArrivalLine[], items: TransferItem[], serials: TransferDetails["serials"]) {
  return serials.flatMap((entry) => {
    const arrived = lines.reduce((sum, line) => {
      const own = items.some((item) => item.id === line.itemId && item.productId === entry.productId);
      return own ? sum + (Number(line.quantity) || 0) + (Number(line.damaged) || 0) : sum;
    }, 0);
    const needed = Math.min(Math.floor(arrived), entry.options.length);
    return needed > 0 ? [{ ...entry, needed }] : [];
  });
}

/** Rules shared by the form and the API. */
export function transferErrors(input: TransferInput, stock: TransferOptions["stock"]): TransferErrors {
  const errors: TransferErrors = {};
  if (!input.fromId) errors.fromId = "Choose where the stock comes from.";
  if (!input.toId) errors.toId = "Choose where it goes.";
  else if (input.toId === input.fromId) errors.toId = "Choose a different warehouse.";
  if (input.note.trim().length > 500) errors.note = "Use 500 characters or fewer.";

  if (input.lines.length === 0) errors.lines = "Add at least one product.";
  else if (input.lines.length > MAX_TRANSFER_LINES) errors.lines = `Use ${MAX_TRANSFER_LINES} lines or fewer.`;
  else if (new Set(input.lines.map(({ stockId }) => stockId)).size !== input.lines.length) errors.lines = "Each product and batch can be listed only once.";

  for (const { stockId, quantity } of input.lines) {
    const found = stock.find((row) => row.id === stockId && row.warehouseId === input.fromId);
    const problem = !found
      ? "This is no longer available in that warehouse. Remove it."
      : (quantityError(quantity, found.unit) ?? (thousandths(quantity) > thousandths(found.available) ? `Only ${found.available} available.` : undefined));
    if (problem) errors.line = { ...errors.line, [stockId]: problem };
  }

  return errors;
}

/** What is wrong with the counted amounts, by item. Lines left empty are skipped. */
export function arrivalErrors(lines: ArrivalLine[], items: TransferItem[]) {
  const errors: Record<string, string> = {};
  for (const { itemId, quantity, damaged } of lines) {
    if (!quantity && !damaged) continue;
    const item = items.find(({ id }) => id === itemId);
    const problem = !item
      ? "This product is not on the transfer."
      : ((quantity ? quantityError(quantity, item.unit, true) : undefined) ??
        (damaged ? quantityError(damaged, item.unit, true) : undefined) ??
        (thousandths(quantity) + thousandths(damaged) > thousandths(item.remaining) ? `Only ${item.remaining} are still on the way.` : undefined));
    if (problem) errors[itemId] = problem;
  }
  return errors;
}

export const TRANSFER_FILTER = ["q", "status", "sort", "dir", "page"] as const;
