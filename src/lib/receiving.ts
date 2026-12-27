import type { MemberRole, ProductUnit, PurchaseOrderStatus } from "@/generated/prisma/enums";
import type { ProductPack } from "@/lib/product";
import { parseSerials, SERIAL_PATTERN } from "@/lib/serial";
import { quantityError } from "@/lib/stock";

/** Whoever orders does not book the goods in, so procurement officers can only look. */
export const RECEIVING_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "WAREHOUSE_MANAGER"];
export const canReceive = (role: MemberRole) => RECEIVING_EDITORS.includes(role);

/** 3 is shown as "GRN-0003" (goods received note). */
export const receiptCode = (number: number) => `GRN-${String(number).padStart(4, "0")}`;

/** Quantities in thousandths, so they add up without rounding errors. */
export const thousandths = (value: string) => Math.round(Number(value || 0) * 1000);

export type ReceivingList = {
  /** "waiting": orders still to arrive. "received": deliveries already booked in. */
  rows: { id: string; orderId: string; code: string; orderNumber: number; supplier: string; status: PurchaseOrderStatus; date: string | null; detail: string }[];
  total: number;
  page: number;
  pages: number;
};

export type ReceivingDetails = {
  order: { id: string; number: number; supplier: string; status: PurchaseOrderStatus; expectedDate: string | null };
  lines: { productId: string; name: string; sku: string; image: string | null; unit: ProductUnit; tracksExpiry: boolean; tracksSerial: boolean; units: ProductPack[]; ordered: string; received: string; remaining: string }[];
  warehouses: { id: string; name: string }[];
  receipts: { id: string; number: number; warehouse: string; user: string; createdAt: string; note: string | null; items: { name: string; unit: ProductUnit; quantity: string; damaged: string; batchNumber: string }[] }[];
  /** Today where the organization is. */
  today: string;
};

/** Empty quantities mean nothing of that kind arrived. `unitId` is the pack they are counted in, empty for the product's own unit. `serials` is typed text. */
export type ReceiveLineInput = { productId: string; unitId: string; quantity: string; damaged: string; batchNumber: string; expiryDate: string; serials: string };
export type ReceiveInput = { requestId: string; warehouseId: string; note: string; lines: ReceiveLineInput[] };
export type ReceiveErrors = { warehouseId?: string; note?: string; lines?: string; line?: Record<string, Partial<Record<keyof ReceiveLineInput, string>>> };
export type ReceiveResult = { success: true } | { success: false; message: string; errors?: ReceiveErrors };

export const arrived = ({ quantity, damaged }: ReceiveLineInput) => thousandths(quantity) + thousandths(damaged) > 0;

const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** A number of packs in the product's own unit, such as 2 cartons of 24 = "48". Null when it has more than three decimals. */
export function inBaseUnits(quantity: string, factor: string) {
  const total = BigInt(thousandths(quantity)) * BigInt(thousandths(factor));
  return total % BigInt(1000) === BigInt(0) ? String(Number(total / BigInt(1000)) / 1000) : null;
}

/** Rules shared by the form and the API. Lines where nothing arrived are ignored. More than what is still open cannot be booked in. */
export function receiveErrors(input: ReceiveInput, lines: ReceivingDetails["lines"], today: string): ReceiveErrors {
  const errors: ReceiveErrors = {};
  if (!input.warehouseId) errors.warehouseId = "Choose a warehouse.";
  if (input.note.trim().length > 500) errors.note = "Use 500 characters or fewer.";

  if (new Set(input.lines.map(({ productId }) => productId)).size !== input.lines.length) errors.lines = "Each product can be listed only once.";
  else if (!input.lines.some((line) => line.quantity || line.damaged)) errors.lines = "Enter what arrived for at least one product.";

  for (const line of input.lines) {
    if (!line.quantity && !line.damaged) continue;
    const open = lines.find(({ productId }) => productId === line.productId);
    const found: Partial<Record<keyof ReceiveLineInput, string>> = {};

    if (!open) found.productId = "This product is not on the order.";
    const factor = line.unitId ? open?.units.find(({ id }) => id === line.unitId)?.factor : "1";
    if (open && !factor) found.unitId = "This pack no longer exists. Refresh the page.";

    // Everything below is checked in the product's own unit.
    const base = { quantity: "", damaged: "" };
    for (const field of ["quantity", "damaged"] as const) {
      if (!line[field]) continue;
      let problem = quantityError(line[field], undefined, true);
      if (!problem) {
        const converted = inBaseUnits(line[field], factor ?? "1");
        if (converted === null) problem = "That is not a whole amount of the product's unit.";
        else {
          base[field] = converted;
          problem = quantityError(converted, open?.unit, true);
        }
      }
      if (problem) found[field] = problem;
    }
    if (open && !found.quantity && !found.damaged) {
      if (!arrived(line)) found.quantity = "Enter a number above 0, or leave both empty.";
      else if (thousandths(base.quantity) + thousandths(base.damaged) > thousandths(open.remaining)) found.quantity = `Only ${open.remaining} are still to come.`;
    }
    // One serial number for each good unit. Damaged units get none.
    if (open?.tracksSerial && !found.quantity) {
      const serials = parseSerials(line.serials);
      const needed = Number(base.quantity || 0);
      if (serials.some((serial) => !SERIAL_PATTERN.test(serial))) found.serials = "A serial number is up to 60 letters, numbers and dashes.";
      else if (new Set(serials).size !== serials.length) found.serials = "A serial number is listed twice.";
      else if (serials.length !== needed) found.serials = `Enter ${needed} serial ${needed === 1 ? "number" : "numbers"}, one for each good unit. There ${serials.length === 1 ? "is 1" : `are ${serials.length}`}.`;
    }
    // Only goods that can be sold need a batch: broken ones are booked under it too, so ask for both.
    if (open?.tracksExpiry) {
      if (!/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(line.batchNumber.trim())) found.batchNumber = "Use up to 40 letters, numbers and dashes, with no spaces.";
      if (!isDate(line.expiryDate)) found.expiryDate = "Enter the expiry date.";
      else if (line.expiryDate < today) found.expiryDate = "This batch has already expired. Do not accept it.";
    }
    if (Object.keys(found).length > 0) errors.line = { ...errors.line, [line.productId]: found };
  }

  return errors;
}

export const RECEIVING_FILTER = ["view", "q", "sort", "dir", "page"] as const;
