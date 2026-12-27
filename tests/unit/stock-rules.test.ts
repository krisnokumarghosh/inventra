import { describe, expect, it } from "vitest";
import { adjustmentErrors, canApproveStock, conditionLabel, isKind, type AdjustmentInput } from "@/lib/adjustment";
import { binCodeError } from "@/lib/bin";
import { canDispatch, dispatchCode, lineKey, packErrors, type ToPack } from "@/lib/dispatch";
import { canChangeStock, formatChange, formatQuantity, openingErrors, quantityError } from "@/lib/stock";
import { arrivalErrors, canApproveTransfers, canMoveStock, serialsArriving, TRANSFER_ACTIONS, transferCode, transferErrors, type TransferItem } from "@/lib/transfer";
import { canEditWarehouses, limitMessage, WAREHOUSE_LIMITS, warehouseErrors } from "@/lib/warehouse";

describe("quantities", () => {
  it("refuses zero, negatives and more than 3 decimals", () => {
    for (const bad of ["0", "-1", "1.2345", "", "abc"]) expect(quantityError(bad, "KILOGRAM")).toBeDefined();
    expect(quantityError("2.5", "KILOGRAM")).toBeUndefined();
    expect(quantityError("0", "PIECE", true)).toBeUndefined();
    expect(quantityError("x", "PIECE", true)).toContain("0 or more");
    expect(quantityError("2.5", "BOX")).toContain("box");
  });

  it("formats numbers", () => {
    expect(formatQuantity("1240.5")).toBe("1,240.5");
    expect(formatChange("5")).toBe("+5");
    expect(formatChange("-3")).toBe("−3");
  });

  it("validates opening stock, with batch and expiry only when tracked", () => {
    const input = { productId: "p", warehouseId: "", quantity: "0", batchNumber: "bad batch", expiryDate: "2026-02-30" };
    expect(Object.keys(openingErrors(input)).sort()).toEqual(["productId", "quantity", "warehouseId"]);
    expect(Object.keys(openingErrors(input, { unit: "PIECE", tracksExpiry: true })).sort()).toEqual(["batchNumber", "expiryDate", "quantity", "warehouseId"]);
    expect(openingErrors({ productId: "p", warehouseId: "w", quantity: "3", batchNumber: "B-1", expiryDate: "2027-01-01" }, { unit: "PIECE", tracksExpiry: true })).toEqual({});
    expect(canChangeStock("INVENTORY_MANAGER")).toBe(true);
    expect(canChangeStock("VIEWER")).toBe(false);
  });
});

describe("adjustments", () => {
  const place = { unit: "PIECE" as const, amounts: { AVAILABLE: "10", DAMAGED: "2", QUARANTINED: "0" } };
  const base: AdjustmentInput = { stockId: "s", kind: "COUNT", from: "AVAILABLE", to: "", quantity: "8", reason: "COUNT_DIFFERENCE", note: "", expected: "10" };

  it("accepts each kind", () => {
    expect(adjustmentErrors(base, place)).toEqual({});
    expect(adjustmentErrors({ ...base, kind: "CONDITION", to: "DAMAGED", quantity: "1", reason: "BROKEN" }, place)).toEqual({});
    expect(adjustmentErrors({ ...base, kind: "REMOVAL", quantity: "10", reason: "LOST" }, place)).toEqual({});
  });

  it("refuses what cannot be", () => {
    expect(adjustmentErrors({ ...base, kind: "NOPE" }, place)).toHaveProperty("kind");
    expect(adjustmentErrors(base)).toHaveProperty("stockId");
    expect(adjustmentErrors({ ...base, from: "DAMAGED" }, place)).toHaveProperty("from");
    expect(adjustmentErrors({ ...base, quantity: "10" }, place).quantity).toContain("already says");
    expect(adjustmentErrors({ ...base, kind: "REMOVAL", quantity: "11", reason: "LOST" }, place).quantity).toContain("more than");
    expect(adjustmentErrors({ ...base, kind: "CONDITION", to: "AVAILABLE", reason: "BROKEN" }, place)).toHaveProperty("to");
    expect(adjustmentErrors({ ...base, kind: "CONDITION", to: "?", reason: "BROKEN" }, place)).toHaveProperty("to");
    expect(adjustmentErrors({ ...base, kind: "REMOVAL", quantity: "1", reason: "LOST", serialIds: ["a", "b"] }, place)).toHaveProperty("serialIds");
    expect(adjustmentErrors({ ...base, reason: "STOLEN" }, place)).toHaveProperty("reason");
    expect(adjustmentErrors({ ...base, reason: "OTHER" }, place)).toHaveProperty("note");
    expect(adjustmentErrors({ ...base, note: "n".repeat(201) }, place)).toHaveProperty("note");
  });

  it("labels and permissions", () => {
    expect(conditionLabel("AVAILABLE")).toBe("Available");
    expect(conditionLabel("AVAILABLE", true)).toBe("Expired");
    expect(conditionLabel("DAMAGED")).toBe("Damaged");
    expect(conditionLabel("QUARANTINED")).toBe("Quarantined");
    expect(isKind("REMOVAL")).toBe(true);
    expect(canApproveStock("ADMIN")).toBe(true);
    expect(canApproveStock("INVENTORY_MANAGER")).toBe(false);
  });
});

describe("dispatch", () => {
  const open: ToPack[] = [
    { itemId: "i", stockId: "s", product: "P", sku: "S", unit: "PIECE", batchNumber: "B", expiryDate: null, expired: false, quantity: "5" },
    { itemId: "j", stockId: "t", product: "P", sku: "S", unit: "PIECE", batchNumber: "C", expiryDate: "2026-01-01", expired: true, quantity: "5" },
  ];

  it("never sends expired stock or more than is held", () => {
    expect(packErrors([{ itemId: "i", stockId: "s", quantity: "5" }, { itemId: "j", stockId: "t", quantity: "" }], open)).toEqual({});
    expect(packErrors([{ itemId: "j", stockId: "t", quantity: "1" }], open)["j:t"]).toContain("expired");
    expect(packErrors([{ itemId: "i", stockId: "s", quantity: "6" }], open)["i:s"]).toContain("more than is held");
    expect(packErrors([{ itemId: "i", stockId: "s", quantity: "1.5" }], open)["i:s"]).toContain("whole");
    expect(packErrors([{ itemId: "z", stockId: "z", quantity: "1" }], open)["z:z"]).toContain("no longer held");
    expect(lineKey({ itemId: "a", stockId: "b" })).toBe("a:b");
    expect(dispatchCode(3)).toBe("DN-0003");
    expect(canDispatch("SALES_MANAGER")).toBe(true);
    expect(canDispatch("FINANCE_OFFICER")).toBe(false);
  });
});

describe("transfers", () => {
  const stock = [{ id: "s", warehouseId: "a", name: "P", sku: "S", unit: "KILOGRAM" as const, batchNumber: "", available: "1.5" }];
  const input = { fromId: "a", toId: "b", note: "", lines: [{ stockId: "s", quantity: "1.5" }] };

  it("validates a request", () => {
    expect(transferErrors(input, stock)).toEqual({});
    expect(transferErrors({ ...input, toId: "a" }, stock)).toHaveProperty("toId");
    expect(Object.keys(transferErrors({ fromId: "", toId: "", note: "x".repeat(501), lines: [] }, stock)).sort()).toEqual(["fromId", "lines", "note", "toId"]);
    expect(transferErrors({ ...input, lines: [...input.lines, ...input.lines] }, stock).lines).toContain("only once");
    expect(transferErrors({ ...input, lines: Array.from({ length: 101 }, (_, i) => ({ stockId: String(i), quantity: "1" })) }, stock).lines).toContain("100");
    expect(transferErrors({ ...input, lines: [{ stockId: "s", quantity: "1.501" }] }, stock).line!.s).toContain("Only 1.5");
    expect(transferErrors({ ...input, fromId: "b", toId: "a" }, stock).line!.s).toContain("no longer available");
  });

  const item = { id: "i", productId: "p", unit: "PIECE", remaining: "5" } as TransferItem;

  it("books no more than is still on the way", () => {
    expect(arrivalErrors([{ itemId: "i", quantity: "3", damaged: "2", expected: "5" }], [item])).toEqual({});
    expect(arrivalErrors([{ itemId: "i", quantity: "", damaged: "", expected: "5" }], [item])).toEqual({});
    expect(arrivalErrors([{ itemId: "i", quantity: "4", damaged: "2", expected: "5" }], [item]).i).toContain("Only 5");
    expect(arrivalErrors([{ itemId: "i", quantity: "", damaged: "1.5", expected: "5" }], [item]).i).toContain("whole");
    expect(arrivalErrors([{ itemId: "x", quantity: "1", damaged: "", expected: "5" }], [item]).x).toContain("not on the transfer");
  });

  it("asks for serial numbers of the units arriving", () => {
    const serials = [{ productId: "p", product: "P", options: [{ id: "1", serial: "A" }] }];
    expect(serialsArriving([{ itemId: "i", quantity: "2", damaged: "1", expected: "5" }], [item], serials)).toEqual([expect.objectContaining({ needed: 1 })]);
    expect(serialsArriving([{ itemId: "other", quantity: "2", damaged: "", expected: "5" }], [item], serials)).toEqual([]);
  });

  it("separates who may move and who may approve", () => {
    expect(canMoveStock("WAREHOUSE_MANAGER")).toBe(true);
    expect(canApproveTransfers("WAREHOUSE_MANAGER")).toBe(false);
    expect(TRANSFER_ACTIONS.send.from).toEqual(["APPROVED"]);
    expect(transferCode(3)).toBe("TR-0003");
  });
});

describe("warehouses and bins", () => {
  it("applies plan limits", () => {
    expect(WAREHOUSE_LIMITS).toEqual({ STARTER: 1, GROWTH: 5, SCALE: Infinity });
    expect(limitMessage("STARTER")).toContain("1 active warehouse.");
    expect(limitMessage("GROWTH")).toContain("5 active warehouses");
    expect(canEditWarehouses("WAREHOUSE_MANAGER")).toBe(true);
    expect(canEditWarehouses("VIEWER")).toBe(false);
  });

  it("checks names and bin codes", () => {
    expect(warehouseErrors({ name: "", address: "a".repeat(201) })).toHaveProperty("address");
    expect(warehouseErrors({ name: "n".repeat(61), address: "" })).toHaveProperty("name");
    expect(warehouseErrors({ name: "Main", address: "" })).toEqual({});
    expect(binCodeError("a-01-3")).toBeUndefined();
    expect(binCodeError("a 1")).toBeDefined();
  });
});
