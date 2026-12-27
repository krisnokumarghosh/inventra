import { describe, expect, it } from "vitest";
import { canCountStock, countCode, isCountStatus } from "@/lib/count";
import { canCreateReturn, canInspectReturns, kindsFor, returnCode, returnErrors, serialsNeeded, type ReturnableOrder } from "@/lib/return";
import { parseSerials, SERIAL_PATTERN } from "@/lib/serial";

const serials = { key: "p1:w1", warehouse: "Main", options: [{ id: "s1", serial: "A" }, { id: "s2", serial: "B" }] };
const order: ReturnableOrder = {
  id: "o",
  number: 1,
  party: "X",
  lines: [
    { key: "a", product: "Phone", sku: "P", unit: "PIECE", note: "", max: "2", group: "g", groupMax: "3", serials },
    { key: "b", product: "Phone", sku: "P", unit: "PIECE", note: "", max: "2", group: "g", groupMax: "3" },
    { key: "c", product: "Rice", sku: "R", unit: "KILOGRAM", note: "", max: "0.3", group: "r", groupMax: "0.3" },
  ],
};
const input = (lines: [string, string][], serialIds?: string[], reason = "Wrong item") => ({
  kind: "sales",
  orderId: "o",
  reason,
  lines: lines.map(([key, quantity]) => ({ key, quantity })),
  serialIds,
});

describe("return quantities", () => {
  it("accepts up to the maximum, with exact decimals", () => {
    expect(returnErrors(input([["c", "0.3"]]), order)).toEqual({});
    expect(returnErrors(input([["b", "2"], ["a", ""]]), order)).toEqual({});
  });

  it("refuses more than a line or its group allows", () => {
    expect(returnErrors(input([["b", "3"]]), order).line!.b).toContain("At most 2");
    expect(returnErrors(input([["a", "2"], ["b", "2"]]), order).line!.b).toContain("Together at most 3");
  });

  it("refuses unknown and repeated lines and bad numbers", () => {
    expect(returnErrors(input([["zz", "1"]]), order).line).toHaveProperty("zz");
    expect(returnErrors(input([["b", "1"], ["b", "1"]]), order).line).toHaveProperty("b");
    expect(returnErrors(input([["b", "1.5"]]), order).line).toHaveProperty("b");
  });

  it("needs an order, a reason and a quantity", () => {
    expect(returnErrors(input([], undefined, ""), undefined)).toEqual({ orderId: expect.any(String), reason: expect.any(String) });
    expect(returnErrors(input([], undefined, "x".repeat(501)), order).reason).toContain("500");
    expect(returnErrors(input([["a", ""]]), order).lines).toBeDefined();
  });
});

describe("serial numbers on returns", () => {
  it("asks for one per unit, capped at what is on record", () => {
    expect(serialsNeeded(input([["a", "2"], ["b", "1"]]).lines, order)).toEqual([expect.objectContaining({ product: "Phone", quantity: 2, needed: 2 })]);
    expect(serialsNeeded(input([["a", "5"], ["a", "1"]]).lines, order)[0]).toMatchObject({ quantity: 6, needed: 2 });
    expect(serialsNeeded(input([["a", "0"], ["zz", "1"]]).lines, order)).toEqual([]);
    expect(serialsNeeded(input([["a", "1"]]).lines, undefined)).toEqual([]);
  });

  it("requires exactly that many, from the offered ones", () => {
    expect(returnErrors(input([["a", "1"]], ["s1"]), order)).toEqual({});
    expect(returnErrors(input([["a", "1"]]), order).serials).toContain("Choose 1 serial number ");
    expect(returnErrors(input([["a", "2"]], ["s1"]), order).serials).toContain("2 serial numbers");
    expect(returnErrors(input([["a", "1"]], ["s1", "other"]), order).serials).toContain("no longer be returned");
  });
});

describe("serial number text", () => {
  it("splits and capitalises", () => {
    expect(parseSerials("sn1, sn2;\nsn3  ")).toEqual(["SN1", "SN2", "SN3"]);
    expect(parseSerials("")).toEqual([]);
  });

  it("allows letters, numbers and dashes up to 60", () => {
    expect(SERIAL_PATTERN.test("AB-1/2.3_4")).toBe(true);
    expect(SERIAL_PATTERN.test("-AB")).toBe(false);
    expect(SERIAL_PATTERN.test("A".repeat(61))).toBe(false);
  });
});

describe("who handles returns and counts", () => {
  it("separates the two kinds of return", () => {
    expect(kindsFor("SALES_MANAGER")).toEqual(["sales"]);
    expect(kindsFor("PROCUREMENT_OFFICER")).toEqual(["purchase"]);
    expect(kindsFor("FINANCE_OFFICER")).toEqual([]);
    expect(canCreateReturn("sales", "VIEWER")).toBe(false);
    expect(canCreateReturn("purchase", "WAREHOUSE_MANAGER")).toBe(true);
    expect(canInspectReturns("SALES_MANAGER")).toBe(false);
    expect(returnCode("sales", 3)).toBe("SR-0003");
    expect(returnCode("purchase", 3)).toBe("RTV-0003");
  });

  it("labels counts", () => {
    expect(countCode(7)).toBe("CC-0007");
    expect(canCountStock("WAREHOUSE_MANAGER")).toBe(true);
    expect(canCountStock("VIEWER")).toBe(false);
    expect(isCountStatus("OPEN")).toBe(true);
    expect(isCountStatus("constructor")).toBe(false);
  });
});
