import { describe, expect, it } from "vitest";
import { ageBucket, ageStock, canSeeActivity, forecastDemand, holdingCost, movementClass, percent, roundQuantity, stockRisk, TAB_INFO, INSIGHT_TABS } from "@/lib/insights";

describe("movement and age", () => {
  it("classes by sell-through", () => {
    expect(movementClass(0, 10)).toBe("Not moving");
    expect(movementClass(5, 5)).toBe("Fast");
    expect(movementClass(4, 6)).toBe("Slow");
  });

  it("puts days into buckets", () => {
    expect([0, 30, 31, 90, 91, 180, 181].map(ageBucket)).toEqual([0, 0, 1, 2, 3, 3, 4]);
  });

  it("ages the newest stock first, and what nothing explains by the fallback", () => {
    const events = [
      { quantity: 10, unitCost: 5, at: 100 },
      { quantity: 10, unitCost: 7, at: 10 },
      { quantity: -5, unitCost: 0 },
      { quantity: 2, unitCost: 9 },
    ];
    const buckets = ageStock(30, events, (at) => at, { unitCost: 1, days: 200 });
    expect(buckets[0]).toEqual({ quantity: 10, value: 70 });
    expect(buckets[3]).toEqual({ quantity: 10, value: 50 });
    // 2 units without a date, 8 without any event.
    expect(buckets[4]).toEqual({ quantity: 10, value: 26 });
    expect(ageStock(0, events, (at) => at, { unitCost: 1, days: 1 }).every((bucket) => bucket.quantity === 0)).toBe(true);
  });
});

describe("forecast", () => {
  it("weighs the last three 30-day periods 3, 2 and 1", () => {
    const sent = [{ daysAgo: 0, quantity: 60 }, { daysAgo: 30, quantity: 30 }, { daysAgo: 89, quantity: 6 }, { daysAgo: 90, quantity: 999 }, { daysAgo: -31, quantity: 999 }];
    expect(forecastDemand(sent, 90)).toEqual({ periods: [60, 30, 6], next30: 41 });
  });

  it("uses only the full periods a new product has", () => {
    const sent = [{ daysAgo: 1, quantity: 10 }];
    expect(forecastDemand(sent, 5).next30).toBe(10);
    expect(forecastDemand(sent, 60).next30).toBe(6);
  });
});

describe("stock risk", () => {
  const position = { supply: 100, next30: 30, minStock: 0, maxStock: null, leadDays: 7 };

  it("warns of a stockout by cover or minimum", () => {
    expect(stockRisk({ ...position, supply: 14 })).toEqual({ cover: 14, risk: "Stockout" });
    expect(stockRisk({ ...position, supply: 15 }).risk).toBeNull();
    expect(stockRisk({ ...position, next30: 0, supply: 5, minStock: 5 })).toEqual({ cover: null, risk: "Stockout" });
  });

  it("warns of overstock by maximum or cover over 180 days", () => {
    expect(stockRisk({ ...position, maxStock: 99 }).risk).toBe("Overstock");
    expect(stockRisk({ ...position, supply: 181 }).risk).toBe("Overstock");
    expect(stockRisk({ ...position, supply: 180 }).risk).toBeNull();
    expect(stockRisk({ ...position, next30: 0 }).risk).toBeNull();
  });
});

describe("small sums", () => {
  it("holding cost, percentages and rounding", () => {
    expect(holdingCost(1000, 12)).toEqual({ yearly: 120, monthly: 10 });
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(1, 0)).toBeNull();
    expect(roundQuantity(1.23456)).toBe(1.235);
  });

  it("only owner and admin see user activity, and every tab is described", () => {
    expect(canSeeActivity("ADMIN")).toBe(true);
    expect(canSeeActivity("VIEWER")).toBe(false);
    for (const tab of INSIGHT_TABS) expect(TAB_INFO[tab].label).toBeTruthy();
  });
});
