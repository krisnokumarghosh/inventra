/*
 * Inventory insights: what the tabs are, and the pure sums behind them, so they can be unit tested.
 * Days are calendar days in the organization's time zone. "Demand" is what left for customers on a dispatch,
 * less completed customer returns, counted against the day it was sent.
 */
import { roundMoney, type CostEvent } from "@/lib/valuation";

export const INSIGHT_TABS = ["movement", "dead", "aging", "forecast", "risk", "expiry", "holding", "suppliers", "activity"] as const;
export type InsightTab = (typeof INSIGHT_TABS)[number];

export const INSIGHT_FILTER = ["tab", "q", "days", "show", "sort", "dir", "page"] as const;

/** The audit log names people, so only these see the activity tab. */
export const canSeeActivity = (role: string) => role === "OWNER" || role === "ADMIN";

type Option = { value: string; label: string };
const periods = (values: number[], prefix: string): Option[] => values.map((days) => ({ value: String(days), label: `${prefix} ${days} days` }));

/** `days` and `show` list their choices with the default first. */
export const TAB_INFO: Record<InsightTab, { label: string; noun: string; days?: Option[]; show?: Option[]; empty: string; notes: string[] }> = {
  movement: {
    label: "Fast and slow",
    noun: "product",
    days: periods([90, 30, 180, 365], "Last"),
    show: [
      { value: "all", label: "All speeds" },
      { value: "Fast", label: "Fast" },
      { value: "Slow", label: "Slow" },
      { value: "Not moving", label: "Not moving" },
    ],
    empty: "Products appear once they have stock or have been dispatched.",
    notes: [
      "Sent: quantity dispatched to customers in the period, less what was returned from those parcels. Transfers and adjustments do not count.",
      "Sell-through: sent ÷ (sent + on hand now). Fast is 50% or more, slow is above 0% and under 50%, not moving is nothing sent.",
    ],
  },
  dead: {
    label: "Dead stock",
    noun: "product",
    days: periods([90, 30, 60, 180, 365], "Idle"),
    empty: "Nothing on hand has been idle that long.",
    notes: [
      "Dead: on hand, with nothing dispatched for at least the chosen days. A product never dispatched is counted from the day its stock first arrived.",
      "Value is at cost, first in first out, the same as on the Stock value page.",
    ],
  },
  aging: {
    label: "Aging",
    noun: "product",
    empty: "Stock ages appear once you have stock on hand.",
    notes: [
      "Stock on hand is taken to be the newest that came in (first in, first out). Age is counted from the day it came in.",
      "Each column is the cost value of the stock of that age. A transfer between warehouses keeps the age. Customer returns and count surpluses count as new stock.",
    ],
  },
  forecast: {
    label: "Forecast",
    noun: "product",
    empty: "A forecast needs at least one dispatch in the last 90 days.",
    notes: [
      "Next 30 days: weighted moving average of the last three 30-day periods, weights 3 (newest), 2 and 1.",
      "Completed customer returns are taken off the period in which the goods were sent.",
      "A product with less history uses only the full periods it has. Under 30 days it shows what was sent so far, so read it as a low figure.",
      "It does not know about seasons, promotions or days when the product was out of stock.",
    ],
  },
  risk: {
    label: "Risk",
    noun: "product",
    show: [
      { value: "all", label: "All risks" },
      { value: "Stockout", label: "Stockout risk" },
      { value: "Overstock", label: "Overstock" },
    ],
    empty: "No product looks likely to run out, or to be overstocked.",
    notes: [
      "Daily demand is the 30-day forecast ÷ 30. Cover is (sellable + incoming) ÷ daily demand. Reserved and expired stock are not sellable.",
      "Stockout risk: cover is no longer than the supplier's delivery time plus 7 days of safety stock, or sellable + incoming is at or below the minimum. The quickest active supplier is used, or 7 days when none says.",
      "Overstock: sellable + incoming is above the maximum, or covers more than 180 days of demand.",
    ],
  },
  expiry: {
    label: "Expiry",
    noun: "row",
    days: periods([30, 60, 90, 180], "Within"),
    show: [
      { value: "all", label: "Expired and near" },
      { value: "Expired", label: "Expired" },
      { value: "Near expiry", label: "Near expiry" },
    ],
    empty: "No batch has expired or is close to it.",
    notes: ["Expired means the expiry date is before today. Every quantity still owned in the batch is counted, at cost, first in first out."],
  },
  holding: {
    label: "Holding cost",
    noun: "product",
    empty: "Holding cost appears once you have stock on hand.",
    notes: [
      "Holding cost per year = value of stock on hand × your yearly holding rate. Per month is a twelfth of that.",
      "It assumes today's stock and value stay the same all year. Value is at cost, first in first out.",
    ],
  },
  suppliers: {
    label: "Suppliers",
    noun: "supplier",
    days: periods([365, 180, 90, 30], "Last"),
    empty: "Add suppliers and place purchase orders to compare them.",
    notes: [
      "Orders placed in the period are counted. An order is judged once it is finished or its expected date has passed.",
      "On time: everything arrived by the expected date. Orders without an expected date are left out of this figure.",
      "Fill rate: value delivered ÷ value ordered, on judged orders. Damaged items count as delivered.",
      "Price: how this supplier's prices compare with the average of all suppliers, on products more than one supplier sells. Below 0% is cheaper.",
      "Returned: value sent back to the supplier in the period. Damaged: share of the delivered value that arrived broken.",
    ],
  },
  activity: {
    label: "User activity",
    noun: "user",
    days: periods([30, 90, 180, 365], "Last"),
    empty: "Nothing was recorded in this period.",
    notes: ["Counted from the audit history. Refused counts attempts that were not allowed or did not succeed."],
  },
};

export type ColumnKind = "text" | "number" | "money" | "percent" | "date";
export type Column = { key: string; label: string; kind: ColumnKind };
export type InsightRow = Record<string, string | number | null> & { id: string };
export type InsightResult = {
  columns: Column[];
  rows: InsightRow[];
  /** For everything the filters match, not only this page. */
  totals: { label: string; value: number; kind: ColumnKind }[];
  /** Something the person should know before reading the figures. */
  warning: string | null;
  total: number;
  page: number;
  pages: number;
};

export const roundQuantity = (value: number) => Math.round(value * 1000) / 1000;

export const movementClass = (sent: number, onHand: number) => {
  if (sent <= 0) return "Not moving";
  return sent / (sent + onHand) >= 0.5 ? "Fast" : "Slow";
};

export const AGE_BUCKETS = ["0–30", "31–60", "61–90", "91–180", "180+"] as const;
const AGE_LIMITS = [30, 60, 90, 180];

export const ageBucket = (days: number) => {
  const index = AGE_LIMITS.findIndex((limit) => days <= limit);
  return index === -1 ? AGE_LIMITS.length : index;
};

/**
 * Splits the stock on hand into age buckets. `events` are oldest first, and `daysAgo` turns an event's time into its age.
 * Stock no event explains is valued at `fallback.unitCost` and aged `fallback.days`.
 */
export function ageStock(onHand: number, events: CostEvent[], daysAgo: (at: number) => number, fallback: { unitCost: number; days: number }) {
  const buckets = AGE_BUCKETS.map(() => ({ quantity: 0, value: 0 }));
  const add = (days: number, quantity: number, unitCost: number) => {
    const bucket = buckets[ageBucket(days)];
    bucket.quantity += quantity;
    bucket.value += quantity * unitCost;
  };

  let left = onHand;
  for (let index = events.length - 1; index >= 0 && left > 0; index--) {
    const { quantity, unitCost, at } = events[index];
    if (quantity <= 0) continue;
    const used = Math.min(left, quantity);
    add(at === undefined ? fallback.days : daysAgo(at), used, unitCost);
    left -= used;
  }
  if (left > 0) add(fallback.days, left, fallback.unitCost);

  return buckets;
}

/**
 * Demand expected in the next 30 days. `sent` is what was dispatched and how many days ago (0 is today),
 * `historyDays` how long the product has had stock.
 */
export function forecastDemand(sent: { daysAgo: number; quantity: number }[], historyDays: number) {
  const periods = [0, 0, 0];
  for (const { daysAgo, quantity } of sent) {
    const period = Math.floor(daysAgo / 30);
    if (period >= 0 && period < periods.length) periods[period] += quantity;
  }

  const used = Math.min(periods.length, Math.max(1, Math.floor(historyDays / 30)));
  let sum = 0;
  let weights = 0;
  for (let index = 0; index < used; index++) {
    sum += periods[index] * (periods.length - index);
    weights += periods.length - index;
  }

  return { periods, next30: roundQuantity(sum / weights) };
}

export const DEFAULT_LEAD_DAYS = 7;
export const SAFETY_DAYS = 7;
export const OVERSTOCK_COVER_DAYS = 180;

type Position = { supply: number; next30: number; minStock: number; maxStock: number | null; leadDays: number };

/** `supply` is sellable stock plus what is on the way. `cover` is null without demand. */
export function stockRisk({ supply, next30, minStock, maxStock, leadDays }: Position) {
  const cover = next30 > 0 ? Math.floor((supply * 30) / next30) : null;
  let risk: "Stockout" | "Overstock" | null = null;
  if ((cover !== null && cover <= leadDays + SAFETY_DAYS) || (minStock > 0 && supply <= minStock)) risk = "Stockout";
  else if ((maxStock !== null && supply > maxStock) || (cover !== null && cover > OVERSTOCK_COVER_DAYS)) risk = "Overstock";

  return { cover, risk };
}

/** Yearly and monthly cost of keeping stock worth `value`, at `rate` percent a year. */
export const holdingCost = (value: number, rate: number) => ({ yearly: roundMoney((value * rate) / 100), monthly: roundMoney((value * rate) / 1200) });

/** A share as a percentage with one decimal, or null when there is nothing to divide by. */
export const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);
