import { describe, expect, it } from "vitest";
import { canCancelRequest, canCreateRequests, canDecideRequest, requestErrors, requestSummary } from "@/lib/purchase-request";
import { canAccept, canEditQuotations, isExpired, quotationCode, quotationErrors } from "@/lib/quotation";
import { arrived, canReceive, inBaseUnits, receiptCode, receiveErrors, thousandths, type ReceivingDetails, type ReceiveLineInput } from "@/lib/receiving";
import { canEditSalesOrders, salesCode, salesOrderErrors } from "@/lib/sales-order";

const units = new Map([["p", "PIECE" as const]]);
const today = "2026-12-27";

describe("purchase requests", () => {
  it("lets an admin decide anyone's request but their own", () => {
    expect(canDecideRequest("OWNER", "u", "u")).toBe(true);
    expect(canDecideRequest("ADMIN", "u", "u")).toBe(false);
    expect(canDecideRequest("ADMIN", "a", "b")).toBe(true);
    expect(canDecideRequest("PROCUREMENT_OFFICER", "a", "b")).toBe(false);
    expect(canCancelRequest("PROCUREMENT_OFFICER", "u", "u")).toBe(true);
    expect(canCancelRequest("PROCUREMENT_OFFICER", "a", "b")).toBe(false);
    expect(canCancelRequest("VIEWER", "u", "u")).toBe(false);
    expect(canCreateRequests("VIEWER")).toBe(false);
  });

  it("validates lines", () => {
    expect(requestErrors({ note: "", lines: [{ productId: "p", quantity: "2" }] }, units)).toEqual({});
    expect(requestErrors({ note: "x".repeat(501), lines: [] }, units)).toEqual({ note: expect.any(String), lines: expect.any(String) });
    expect(requestErrors({ note: "", lines: [{ productId: "p", quantity: "1" }, { productId: "p", quantity: "1" }] }, units).lines).toContain("only once");
    expect(requestErrors({ note: "", lines: Array.from({ length: 101 }, () => ({ productId: "p", quantity: "1" })) }, units).lines).toContain("100");
    expect(requestErrors({ note: "", lines: [{ productId: "z", quantity: "0" }] }, units).line!.z).toHaveProperty("quantity");
    expect(requestSummary("Created", 1, 1)).toBe("Created purchase request PR-0001 with 1 product");
    expect(requestSummary("Created", 1, 3)).toContain("3 products");
  });
});

describe("quotations", () => {
  const input = { supplierId: "s", validUntil: today, note: "", lines: [{ productId: "p", quantity: "1", price: "5" }] };

  it("expires after the valid-until day", () => {
    expect(isExpired(today, today)).toBe(false);
    expect(isExpired("2026-12-26", today)).toBe(true);
    expect(isExpired(null, today)).toBe(false);
    expect(canAccept("OPEN", today, today)).toBe(true);
    expect(canAccept("ACCEPTED", today, today)).toBe(false);
    expect(quotationCode(2)).toBe("QT-0002");
    expect(canEditQuotations("ADMIN")).toBe(true);
  });

  it("validates", () => {
    expect(quotationErrors(input, units, today)).toEqual({});
    expect(quotationErrors({ supplierId: "", validUntil: "", note: "x".repeat(501), lines: [] }, units, today)).toHaveProperty("validUntil");
    expect(quotationErrors({ ...input, validUntil: "2026-12-01" }, units, today)).toHaveProperty("validUntil");
    expect(quotationErrors({ ...input, lines: [input.lines[0], input.lines[0]] }, units, today).lines).toContain("only once");
    expect(quotationErrors({ ...input, lines: Array.from({ length: 101 }, () => input.lines[0]) }, units, today).lines).toContain("100");
    expect(Object.keys(quotationErrors({ ...input, lines: [{ productId: "z", quantity: "0", price: "" }] }, units, today).line!.z).sort()).toEqual(["price", "productId", "quantity"]);
  });
});

describe("sales orders", () => {
  const input = { customerName: "Rahim", customerPhone: "", warehouseId: "w", dueDate: "", note: "", lines: [{ productId: "p", quantity: "1", price: "5" }] };

  it("validates", () => {
    expect(salesOrderErrors(input, units, today)).toEqual({});
    expect(salesOrderErrors({ ...input, customerName: "", customerPhone: "abc", warehouseId: "", dueDate: "2026-01-01", note: "x".repeat(501), lines: [] }, units, today)).toEqual({
      customerName: expect.any(String),
      customerPhone: expect.any(String),
      warehouseId: expect.any(String),
      dueDate: expect.any(String),
      note: expect.any(String),
      lines: expect.any(String),
    });
    expect(salesOrderErrors({ ...input, lines: [input.lines[0], input.lines[0]] }, units, today).lines).toContain("only once");
    expect(salesOrderErrors({ ...input, lines: Array.from({ length: 101 }, () => input.lines[0]) }, units, today).lines).toContain("100");
    expect(salesOrderErrors({ ...input, lines: [{ productId: "z", quantity: "1", price: "x" }] }, units, today).line!.z).toEqual({ quantity: expect.any(String), price: expect.any(String) });
    expect(salesCode(3)).toBe("SO-0003");
    expect(canEditSalesOrders("WAREHOUSE_MANAGER")).toBe(false);
  });
});

describe("receiving", () => {
  const base = { sku: "s", image: null, ordered: "10", received: "0", remaining: "10", units: [{ id: "c", name: "Carton", factor: "5" }] };
  const open: ReceivingDetails["lines"] = [
    { ...base, productId: "p", name: "Plain", unit: "PIECE", tracksExpiry: false, tracksSerial: false },
    { ...base, productId: "e", name: "Milk", unit: "LITRE", tracksExpiry: true, tracksSerial: false, units: [{ id: "h", name: "Half", factor: "0.5" }] },
    { ...base, productId: "s", name: "Phone", unit: "PIECE", tracksExpiry: false, tracksSerial: true },
  ];
  const line = (values: Partial<ReceiveLineInput>): ReceiveLineInput => ({ productId: "p", unitId: "", quantity: "", damaged: "", batchNumber: "", expiryDate: "", serials: "", ...values });
  const check = (...lines: ReceiveLineInput[]) => receiveErrors({ requestId: "r", warehouseId: "w", note: "", lines }, open, today);

  it("converts packs to the product's unit", () => {
    expect(inBaseUnits("2", "24")).toBe("48");
    expect(inBaseUnits("0.001", "0.5")).toBeNull();
    expect(thousandths("")).toBe(0);
    expect(arrived(line({ damaged: "1" }))).toBe(true);
    expect(receiptCode(3)).toBe("GRN-0003");
    expect(canReceive("PROCUREMENT_OFFICER")).toBe(false);
  });

  it("allows partial receiving but never more than is open", () => {
    expect(check(line({ quantity: "4" }))).toEqual({});
    expect(check(line({ quantity: "2", unitId: "c" }))).toEqual({});
    expect(check(line({ quantity: "3", unitId: "c" })).line!.p.quantity).toContain("Only 10");
    expect(check(line({ quantity: "9", damaged: "2" })).line!.p.quantity).toContain("Only 10");
    expect(check(line({ quantity: "0" })).line!.p.quantity).toContain("above 0");
  });

  it("refuses bad headers and lines", () => {
    expect(receiveErrors({ requestId: "r", warehouseId: "", note: "x".repeat(501), lines: [] }, open, today)).toEqual({ warehouseId: expect.any(String), note: expect.any(String), lines: expect.any(String) });
    expect(check(line({ quantity: "1" }), line({ quantity: "1" })).lines).toContain("only once");
    expect(check(line({ productId: "z", quantity: "1" })).line!.z).toHaveProperty("productId");
    expect(check(line({ quantity: "1", unitId: "gone" })).line!.p).toHaveProperty("unitId");
    expect(check(line({ quantity: "x" })).line!.p).toHaveProperty("quantity");
    expect(check(line({ quantity: "1.5" })).line!.p.quantity).toContain("whole");
    expect(check(line({ productId: "e", unitId: "h", quantity: "0.001", batchNumber: "B", expiryDate: "2027-01-01" })).line!.e.quantity).toContain("whole amount");
  });

  it("requires a batch and an unexpired date for expiry products", () => {
    expect(check(line({ productId: "e", quantity: "1", batchNumber: "B1", expiryDate: "2027-01-01" }))).toEqual({});
    expect(check(line({ productId: "e", quantity: "1" })).line!.e).toEqual({ batchNumber: expect.any(String), expiryDate: expect.any(String) });
    expect(check(line({ productId: "e", quantity: "1", batchNumber: "B1", expiryDate: "2026-12-26" })).line!.e.expiryDate).toContain("expired");
  });

  it("requires one serial number per good unit", () => {
    expect(check(line({ productId: "s", quantity: "2", serials: "a1, a2" }))).toEqual({});
    expect(check(line({ productId: "s", quantity: "2", serials: "a1" })).line!.s.serials).toContain("There is 1");
    expect(check(line({ productId: "s", quantity: "1", serials: "" })).line!.s.serials).toContain("There are 0");
    expect(check(line({ productId: "s", quantity: "2", serials: "a1 a1" })).line!.s.serials).toContain("twice");
    expect(check(line({ productId: "s", quantity: "1", serials: "-bad" })).line!.s.serials).toContain("letters");
  });
});
