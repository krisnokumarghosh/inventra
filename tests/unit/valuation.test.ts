import { describe, expect, it } from "vitest";
import { averageCost, dispatchCosts, fifoValue, roundMoney, type CostEvent } from "@/lib/valuation";

// The example in the PRD: 100 units at ৳100, then 100 at ৳120.
const bought: CostEvent[] = [
  { quantity: 100, unitCost: 100 },
  { quantity: 100, unitCost: 120 },
];
const sold: CostEvent[] = [...bought, { quantity: -150, unitCost: 0, dispatchId: "d1" }];

describe("PRD example", () => {
  it("issuing 150 costs ৳16,000 first in, first out", () => {
    expect(dispatchCosts(sold, 0).get("d1")!.fifo).toBe(16000);
  });

  it("the weighted average is ৳110 a unit", () => {
    expect(averageCost(bought, 0)).toBe(110);
    expect(dispatchCosts(sold, 0).get("d1")!.wac).toBe(16500);
  });

  it("the 50 left are the newest", () => {
    expect(fifoValue(50, sold, 0)).toBe(6000);
  });
});

describe("fallback cost", () => {
  it("values stock no delivery explains", () => {
    expect(fifoValue(10, [], 5)).toBe(50);
    expect(fifoValue(250, bought, 90)).toBe(100 * 100 + 100 * 120 + 50 * 90);
    expect(averageCost([], 7)).toBe(7);
  });

  it("prices what goes out beyond the known layers", () => {
    const costs = dispatchCosts([{ quantity: 2, unitCost: 10 }, { quantity: -5, unitCost: 0, dispatchId: "d" }], 4);
    expect(costs.get("d")!.fifo).toBe(2 * 10 + 3 * 4);
  });
});

describe("dispatches", () => {
  it("adds up the lines of one dispatch", () => {
    const costs = dispatchCosts([...bought, { quantity: -100, unitCost: 0, dispatchId: "d" }, { quantity: -50, unitCost: 0, dispatchId: "d" }], 0);
    expect(costs.get("d")!.fifo).toBe(16000);
  });

  it("uses stock without recording a cost when it was not a dispatch", () => {
    const events = [...bought, { quantity: -100, unitCost: 0 }];
    expect(dispatchCosts(events, 0).size).toBe(0);
    expect(fifoValue(100, events, 0)).toBe(12000);
  });
});

describe("returns from customers", () => {
  it("come back at what they cost when sent, for each method", () => {
    const events: CostEvent[] = [...sold, { quantity: 30, unitCost: 999, returnOf: "d1" }];
    // 80 on hand: the 50 left at 120, and 30 at 16000 / 150 each.
    expect(fifoValue(80, events, 0)).toBeCloseTo(6000 + 30 * (16000 / 150), 6);
    expect(averageCost(events, 0)).toBeCloseTo(110, 6);
  });

  it("use their own price when the dispatch is unknown", () => {
    expect(fifoValue(1, [{ quantity: 1, unitCost: 12, returnOf: "gone" }], 0)).toBe(12);
  });
});

describe("returns to suppliers", () => {
  it("take out the layer bought at that price first", () => {
    const events: CostEvent[] = [...bought, { quantity: -100, unitCost: 120, atCost: true }];
    expect(fifoValue(100, events, 0)).toBe(10000);
    expect(averageCost(events, 0)).toBe(100);
  });

  it("take what was already used up from the oldest", () => {
    const events: CostEvent[] = [...bought, { quantity: -150, unitCost: 120, atCost: true }];
    expect(fifoValue(50, events, 0)).toBe(5000);
  });

  it("leave the average alone when nothing is left, and never go below zero", () => {
    expect(averageCost([...bought, { quantity: -200, unitCost: 100, atCost: true }], 0)).toBe(110);
    expect(averageCost([...bought, { quantity: -199, unitCost: 500, atCost: true }], 0)).toBe(0);
  });
});

describe("roundMoney", () => {
  it("rounds half up to 2 decimals", () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(2.344)).toBe(2.34);
    expect(roundMoney(0)).toBe(0);
  });
});
