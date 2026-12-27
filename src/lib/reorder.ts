import type { ProductUnit } from "@/generated/prisma/enums";

/**
 * The reorder rule, used by the API and the page:
 * - "On hand" is the stock that can be sold now (not expired) plus what is on the way: stock in transit and placed purchase orders.
 *   Draft and cancelled orders do not count.
 * - Average daily demand: what was sent to customers in the last 90 days, less completed returns of it, divided by
 *   the days since the product first had stock (at least 30, at most 90).
 * - Delivery time: the cheapest active supplier's delivery days, or 7 when unknown. Safety stock: 7 days of demand.
 * - Reorder point: the higher of the minimum stock and demand over delivery time plus safety stock.
 *   A product needs ordering when "on hand" is at or below it.
 * - The suggested order is maximum stock + demand during delivery - "on hand", at least up to the reorder point,
 *   never below 0. Without a maximum there is no suggestion.
 * - A product with no demand keeps the simple rule: at or below minimum, order maximum - "on hand".
 * Demand figures are rounded up, to whole units or 3 decimals. All of it is calculated in the database with exact decimals.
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
  /** The higher of the minimum and what delivery time and safety stock need. */
  reorderPoint: string;
  /** Average sent per day, rounded to 2 decimals. "0" when nothing was sent. */
  dailyDemand: string;
  leadDays: number;
  /** Quantity to order. Null when no maximum is set. */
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
