import type { ProductUnit } from "@/generated/prisma/enums";

/*
 * Sales are what was sent, at the price on the order, in the period it was sent. Cost of goods sold is
 * what those goods cost, first in first out or at the weighted average. Gross profit is the difference.
 * A completed customer return takes its sales and cost back out in the period it was inspected.
 */

type Money = { sales: string; cost: string; profit: string; margin: string | null };

export type ProfitReport = {
  items: (Money & { productId: string; name: string; sku: string; unit: ProductUnit; quantity: string })[];
  /** For everything the filters match, not only this page. */
  totals: Money;
  /** The same totals with the other costing method, to compare. */
  other: { cost: string; profit: string };
  total: number;
  page: number;
  pages: number;
};

export const PERIODS = [
  { value: "all", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "year", label: "This year" },
  { value: "ever", label: "All time" },
];

export const METHODS = [
  { value: "all", label: "First in, first out" },
  { value: "wac", label: "Weighted average" },
];

/** The first and last day of a period, as "2026-12-01". `today` is where the organization is. */
export function periodDays(period: string | null, today: string): [string, string] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (period === "ever") return ["0000-01-01", today];
  if (period === "year") return [`${year}-01-01`, today];
  if (period !== "last-month") return [`${today.slice(0, 7)}-01`, today];

  const last = new Date(Date.UTC(year, month - 1, 0)).toISOString().slice(0, 10);
  return [`${last.slice(0, 7)}-01`, last];
}

export const PROFIT_FILTER = ["q", "period", "method", "sort", "dir", "page"] as const;
