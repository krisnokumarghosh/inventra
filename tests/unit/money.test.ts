import { describe, expect, it, vi } from "vitest";
import { billingView, planLimit, trialDaysLeft } from "@/lib/billing";
import { canRecordPayments, centsOf, isPaymentMethod, moneyText, paymentErrors, paymentSummary } from "@/lib/payment";
import { isUpgrade, priceText } from "@/lib/plan-price";
import { periodDays } from "@/lib/profit";
import { canEditPurchaseOrders, lineCents, orderCode, purchaseOrderErrors, taxOf, totalOf } from "@/lib/purchase-order";

describe("order money", () => {
  it("rounds each line half up to 2 decimals", () => {
    expect(lineCents("3", "19.99")).toBe(BigInt(5997));
    expect(lineCents("0.5", "0.01")).toBe(BigInt(1));
    expect(lineCents("0.499", "0.01")).toBe(BigInt(0));
    expect(lineCents(".5", "2")).toBe(BigInt(100));
  });

  it("adds rounded lines", () => {
    expect(totalOf([{ quantity: "0.5", price: "0.01" }, { quantity: "0.5", price: "0.01" }])).toBe("0.02");
    expect(totalOf([])).toBe("0.00");
  });

  it("adds tax on top, rounded half up", () => {
    expect(taxOf("100.00", "7.5")).toEqual({ rate: "7.5", amount: "7.50", total: "107.50" });
    expect(taxOf("0.10", "5")).toEqual({ rate: "5", amount: "0.01", total: "0.11" });
    expect(taxOf("100", "0")).toBeNull();
    expect(taxOf("100", "0.00")).toBeNull();
  });

  it("formats order numbers and limits editors", () => {
    expect(orderCode(12)).toBe("PO-0012");
    expect(canEditPurchaseOrders("PROCUREMENT_OFFICER")).toBe(true);
    expect(canEditPurchaseOrders("VIEWER")).toBe(false);
  });
});

describe("purchase order rules", () => {
  const units = new Map([["p1", "PIECE" as const]]);
  const valid = { supplierId: "s", expectedDate: "2026-12-28", note: "", lines: [{ productId: "p1", quantity: "2", price: "10" }] };

  it("accepts a good order", () => {
    expect(purchaseOrderErrors(valid, units, "2026-12-27")).toEqual({});
  });

  it("reports each problem", () => {
    const errors = purchaseOrderErrors({ supplierId: "", expectedDate: "2026-02-30", note: "x".repeat(501), lines: [] }, units, "2026-12-27");
    expect(Object.keys(errors).sort()).toEqual(["expectedDate", "lines", "note", "supplierId"]);
    expect(purchaseOrderErrors({ ...valid, expectedDate: "2026-12-26" }, units, "2026-12-27").expectedDate).toBeDefined();
  });

  it("checks the lines", () => {
    const line = valid.lines[0];
    expect(purchaseOrderErrors({ ...valid, lines: [line, line] }, units, "2026-12-27").lines).toContain("only once");
    expect(purchaseOrderErrors({ ...valid, lines: Array.from({ length: 101 }, () => line) }, units, "2026-12-27").lines).toContain("100");
    const bad = purchaseOrderErrors({ ...valid, lines: [{ productId: "gone", quantity: "0", price: "x" }] }, units, "2026-12-27");
    expect(Object.keys(bad.line!.gone).sort()).toEqual(["price", "productId", "quantity"]);
  });
});

describe("supplier payments", () => {
  const input = { supplierId: "s", purchaseOrderId: "", amount: "12.5", method: "CASH", reference: "", paidOn: "2026-12-27", note: "" };

  it("counts in whole cents", () => {
    expect(centsOf("12.5")).toBe(BigInt(1250));
    expect(centsOf(" 7 ")).toBe(BigInt(700));
    expect(centsOf("1.234")).toBeNull();
    expect(centsOf("-1")).toBeNull();
    expect(moneyText(BigInt(125000))).toBe("1250.00");
    expect(moneyText(BigInt(-5))).toBe("-0.05");
  });

  it("validates a payment", () => {
    expect(paymentErrors(input, "2026-12-27")).toEqual({});
    const errors = paymentErrors({ ...input, supplierId: "", amount: "0", method: "BARTER", paidOn: "2026-12-28", reference: "r".repeat(81), note: "n".repeat(501) }, "2026-12-27");
    expect(Object.keys(errors).sort()).toEqual(["amount", "method", "note", "paidOn", "reference", "supplierId"]);
    expect(paymentErrors({ ...input, amount: "abc", paidOn: "soon" }, "2026-12-27")).toHaveProperty("paidOn", "Enter the date you paid.");
  });

  it("lets only owner, admin and finance record", () => {
    expect(["OWNER", "ADMIN", "FINANCE_OFFICER"].every((role) => canRecordPayments(role as "OWNER"))).toBe(true);
    expect(canRecordPayments("VIEWER")).toBe(false);
  });

  it("describes a payment for the audit trail", () => {
    expect(paymentSummary("Recorded", "1250.00", "Karim Traders", "BANK", "PO-0004")).toBe("Recorded payment of 1250.00 to Karim Traders by bank transfer for PO-0004");
    expect(paymentSummary("Voided", "1.00", "K", "CASH", null)).toBe("Voided payment of 1.00 to K by cash");
    expect(isPaymentMethod("CHEQUE")).toBe(true);
    expect(isPaymentMethod("toString")).toBe(false);
  });
});

describe("profit periods", () => {
  it("gives the first and last day", () => {
    expect(periodDays(null, "2026-12-27")).toEqual(["2026-12-01", "2026-12-27"]);
    expect(periodDays("year", "2026-12-27")).toEqual(["2026-01-01", "2026-12-27"]);
    expect(periodDays("ever", "2026-12-27")).toEqual(["0000-01-01", "2026-12-27"]);
    expect(periodDays("last-month", "2026-12-27")).toEqual(["2026-11-01", "2026-11-30"]);
    expect(periodDays("last-month", "2026-01-05")).toEqual(["2025-12-01", "2025-12-31"]);
  });
});

describe("plans and billing", () => {
  it("only upgrades to a priced plan", () => {
    expect(isUpgrade("STARTER", "GROWTH")).toBe(true);
    expect(isUpgrade("GROWTH", "SCALE")).toBe(true);
    expect(isUpgrade("GROWTH", "GROWTH")).toBe(false);
    expect(isUpgrade("SCALE", "GROWTH")).toBe(false);
    expect(isUpgrade("GROWTH", "STARTER")).toBe(false);
    expect(priceText(4900)).toBe("$49.00");
  });

  it("shows usage against plan limits", () => {
    const view = billingView("STARTER", 3, 1);
    expect(view.users).toEqual({ used: 3, limit: 10 });
    expect(view.warehouses).toEqual({ used: 1, limit: 1 });
    expect(view.plans.filter((plan) => plan.current).map((plan) => plan.plan)).toEqual(["STARTER"]);
    expect(planLimit(Infinity)).toBeNull();
  });

  it("counts trial days, never below 1", () => {
    vi.useFakeTimers({ now: new Date("2026-12-27T00:00:00Z") });
    expect(trialDaysLeft("2026-12-30T00:00:00Z")).toBe(3);
    expect(trialDaysLeft("2026-12-01T00:00:00Z")).toBe(1);
    vi.useRealTimers();
  });
});
