import type { ProductUnit } from "@/generated/prisma/enums";

/*
 * How stock is valued. Costs are followed for the organization as a whole, so moving stock between
 * warehouses changes no value. Sums are worked out unrounded and rounded to 2 decimals per product.
 */

/*
 * Returns: goods a customer sends back come in again at what they cost when they were sent, worked out for
 * each method. Goods sent back to a supplier leave at the price they were bought for, so the stock value
 * drops by the same amount as what is owed to that supplier.
 */

/** One change to how much of a product the organization has. Above zero is stock coming in, at `unitCost` each. */
export type CostEvent = {
  quantity: number;
  unitCost: number;
  dispatchId?: string | null;
  /** Set when a customer sent back goods of that dispatch. */
  returnOf?: string | null;
  /** Goods sent back to a supplier, taken out at `unitCost`. */
  atCost?: boolean;
  at?: number;
};

/** Goes through one product's events, oldest first, and keeps what is on hand and what each dispatch cost. */
function walk(events: CostEvent[], fallback: number) {
  const layers: { quantity: number; unitCost: number }[] = [];
  const costs = new Map<string, { fifo: number; wac: number }>();
  const sent = new Map<string, number>();
  let held = 0;
  let average = fallback;

  for (const { quantity, unitCost, dispatchId, returnOf, atCost } of events) {
    if (quantity > 0) {
      const cost = returnOf ? costs.get(returnOf) : undefined;
      const from = returnOf ? sent.get(returnOf) : undefined;
      layers.push({ quantity, unitCost: cost && from ? cost.fifo / from : unitCost });
      average = (held * average + quantity * (cost && from ? cost.wac / from : unitCost)) / (held + quantity);
      held += quantity;
      continue;
    }

    const out = -quantity;
    let left = out;
    let fifo = 0;
    if (atCost) {
      // Stock bought at that price goes first. What was already used up is taken from the oldest.
      for (let index = 0; index < layers.length && left > 0; index++) {
        if (layers[index].unitCost !== unitCost) continue;
        const used = Math.min(left, layers[index].quantity);
        left -= used;
        layers[index].quantity -= used;
        if (layers[index].quantity <= 0) layers.splice(index--, 1);
      }
      if (held - out > 0.0005) average = Math.max((held * average - out * unitCost) / (held - out), 0);
    }
    while (left > 0 && layers.length > 0) {
      const used = Math.min(left, layers[0].quantity);
      fifo += used * layers[0].unitCost;
      left -= used;
      layers[0].quantity -= used;
      if (layers[0].quantity <= 0) layers.shift();
    }
    fifo += left * fallback;
    held = Math.max(held - out, 0);

    if (dispatchId) {
      const cost = costs.get(dispatchId) ?? { fifo: 0, wac: 0 };
      costs.set(dispatchId, { fifo: cost.fifo + fifo, wac: cost.wac + out * average });
      sent.set(dispatchId, (sent.get(dispatchId) ?? 0) + out);
    }
  }

  return { layers, average, costs };
}

/**
 * First in, first out: the oldest stock is used first, so what is on hand is the newest that came in.
 * `events` are oldest first. Anything no delivery explains is valued at `fallback`.
 */
export function fifoValue(onHand: number, events: CostEvent[], fallback: number) {
  const { layers } = walk(events, fallback);
  let left = onHand;
  let value = 0;
  for (let index = layers.length - 1; index >= 0 && left > 0; index--) {
    const used = Math.min(left, layers[index].quantity);
    value += used * layers[index].unitCost;
    left -= used;
  }
  return value + Math.max(left, 0) * fallback;
}

/** Weighted average cost of one unit. It changes when stock comes in or goes back to a supplier. */
export const averageCost = (events: CostEvent[], fallback: number) => walk(events, fallback).average;

/** What each dispatch cost, both ways. `events` are one product's, oldest first. */
export const dispatchCosts = (events: CostEvent[], fallback: number) => walk(events, fallback).costs;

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
