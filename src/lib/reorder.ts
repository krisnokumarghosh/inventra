import type { ProductUnit } from "@/generated/prisma/enums";

/**
 * The reorder rule, used by the API and the page:
 * - "On hand" is the stock that can be sold now (not expired) plus what is on the way: stock in transit and placed purchase orders.
 *   Draft and cancelled orders do not count.
 * - A product needs ordering when "on hand" is at or below its minimum stock.
 * - The suggested order is maximum stock - "on hand", never below 0. Without a maximum there is no suggestion.
 * The suggestion is calculated in the database with exact decimals, not in JavaScript floats.
 */
export const REORDER_FILTER = ["q", "sort", "dir", "page"] as const;

export type ReorderSupplier = { id: string; name: string; price: string; deliveryDays: number | null };

export type ReorderItem = {
  id: string;
  name: string;
  sku: string;
  image: string | null;
  unit: ProductUnit;
  minStock: string;
  maxStock: string | null;
  available: string;
  /** In transit, plus on placed purchase orders. */
  incoming: string;
  /** Available plus incoming. */
  onHand: string;
  /** Quantity to order to reach the maximum. Null when no maximum is set. */
  suggested: string | null;
  /** The cheapest active supplier of this product, if any. */
  supplier: ReorderSupplier | null;
};

export type ReorderCounts = {
  /** Every product that needs ordering. */
  due: number;
  /** Of those, the ones with nothing that can be sold now. */
  out: number;
  /** Of those, the ones with no maximum set, so no suggestion. */
  noMaximum: number;
};

export type ReorderList = { items: ReorderItem[]; total: number; page: number; pages: number; counts: ReorderCounts };
