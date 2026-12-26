import type { ProductUnit } from "@/generated/prisma/enums";

/*
 * How stock is valued. Costs are followed for the organization as a whole, so moving stock between
 * warehouses changes no value. Sums are worked out unrounded and rounded to 2 decimals per product.
 */

/** One change to how much of a product the organization has. Above zero is stock coming in, at `unitCost` each. */
export type CostEvent = { quantity: number; unitCost: number; dispatchId?: string | null; at?: number };

/**
 * First in, first out: the oldest stock is used first, so what is on hand is the newest that came in.
 * `events` are oldest first. Anything no delivery explains is valued at `fallback`.
 */
export function fifoValue(onHand: number, events: CostEvent[], fallback: number) {
  let left = onHand;
  let value = 0;
  for (let index = events.length - 1; index >= 0 && left > 0; index--) {
    const { quantity, unitCost } = events[index];
    if (quantity <= 0) continue;
    const used = Math.min(left, quantity);
    value += used * unitCost;
    left -= used;
  }
  return value + Math.max(left, 0) * fallback;
}

/** Weighted average cost of one unit. It changes when stock comes in, never when stock goes out. */
export function averageCost(events: CostEvent[], fallback: number) {
  let held = 0;
  let average = fallback;
  for (const { quantity, unitCost } of events) {
    if (quantity > 0) {
      average = (held * average + quantity * unitCost) / (held + quantity);
      held += quantity;
    } else held = Math.max(held + quantity, 0);
  }
  return average;
}

/** What each dispatch cost, both ways. `events` are one product's, oldest first. */
export function dispatchCosts(events: CostEvent[], fallback: number) {
  const layers: CostEvent[] = [];
  const costs = new Map<string, { fifo: number; wac: number }>();
  let held = 0;
  let average = fallback;

  for (const { quantity, unitCost, dispatchId } of events) {
    if (quantity > 0) {
      layers.push({ quantity, unitCost });
      average = (held * average + quantity * unitCost) / (held + quantity);
      held += quantity;
      continue;
    }

    let left = -quantity;
    let fifo = 0;
    while (left > 0 && layers.length > 0) {
      const used = Math.min(left, layers[0].quantity);
      fifo += used * layers[0].unitCost;
      left -= used;
      layers[0].quantity -= used;
      if (layers[0].quantity <= 0) layers.shift();
    }
    fifo += left * fallback;
    held = Math.max(held + quantity, 0);

    if (dispatchId) {
      const cost = costs.get(dispatchId) ?? { fifo: 0, wac: 0 };
      costs.set(dispatchId, { fifo: cost.fifo + fifo, wac: cost.wac - quantity * average });
    }
  }

  return costs;
}

export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export type Valuation = {
  items: { productId: string; name: string; sku: string; unit: ProductUnit; quantity: string; fifoUnit: string; fifo: string; wacUnit: string; wac: string }[];
  /** For everything the filters match, not only this page. `unsellable` is damaged, quarantined or expired, by FIFO. */
  totals: { fifo: string; wac: string; unsellable: string };
  warehouses: { id: string; name: string; fifo: string; wac: string }[];
  /** Every warehouse, to choose from. */
  choices: { id: string; name: string }[];
  total: number;
  page: number;
  pages: number;
};

export const VALUATION_FILTER = ["q", "warehouse", "sort", "dir", "page"] as const;
