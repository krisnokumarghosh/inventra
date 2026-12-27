import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/product-csv";
import { csvCell, csvFileName, csvRows, defaultRange, readRange, toCsv, type ReportResult } from "@/lib/report";

describe("writing CSV", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(12.5)).toBe("12.5");
    expect(csvCell(Number.NaN)).toBe("");
  });

  it("stops text from running as a spreadsheet formula", () => {
    for (const start of ["=", "+", "-", "@", "\t"]) expect(csvCell(`${start}1`).startsWith(`'${start}`)).toBe(true);
    expect(csvCell(-3)).toBe("-3");
  });

  it("starts with a byte-order mark and ends lines with CRLF", () => {
    expect(toCsv(["A", "B"], [["1", 2]])).toBe("\uFEFFA,B\r\n1,2\r\n");
  });

  it("builds rows for each report", () => {
    const counts = { total: 1, page: 1, pages: 1, capped: false };
    const stock: ReportResult = { kind: "stock", ...counts, rows: [{ product: "P", sku: "S", unit: "pc", warehouse: "W", available: "1", reserved: "2", damaged: "3", quarantined: "4", inTransit: "5", expired: "6" }] };
    expect(csvRows(stock)).toEqual([["P", "S", "pc", "W", 1, 2, 3, 4, 5, 6]]);
    const order = { id: "i", number: 2, status: "Ordered", orderedOn: "2026-12-01", lines: 1, total: "10.50" };
    expect(csvRows({ kind: "purchase-orders", ...counts, rows: [{ ...order, supplier: "S", expectedOn: null }] })[0]).toEqual(["PO-0002", "S", "Ordered", "2026-12-01", null, 1, 10.5]);
    expect(csvRows({ kind: "sales-orders", ...counts, rows: [{ ...order, customer: "C", warehouse: "W", dueOn: null }] })[0][0]).toBe("SO-0002");
  });

  it("names files and reads date ranges", () => {
    expect(csvFileName("stock", null, "2026-12-27")).toBe("stock_2026-12-27.csv");
    expect(csvFileName("sales-orders", { from: "2026-12-01", to: "2026-12-27" }, "x")).toBe("sales-orders_2026-12-01_2026-12-27.csv");
    expect(defaultRange("2026-12-27")).toEqual({ from: "2026-12-01", to: "2026-12-27" });
    expect(readRange(null, null, "2026-12-27")).toEqual({ from: "2026-12-01", to: "2026-12-27" });
    expect(readRange("2026-02-30", null, "2026-12-27")).toHaveProperty("error");
    expect(readRange("2026-12-20", "2026-12-10", "2026-12-27")).toHaveProperty("error");
  });
});

describe("reading CSV", () => {
  it("handles quotes, line breaks, blank lines and CRLF", () => {
    expect(parseCsv('\uFEFFa,b\r\n\r\n"x, y","say ""hi""\nbye"\r\n')).toEqual([
      { line: 1, cells: ["a", "b"] },
      { line: 3, cells: ["x, y", 'say "hi"\nbye'] },
    ]);
  });

  it("removes the formula guard the export added", () => {
    expect(parseCsv("'=1,'quoted'")![0].cells).toEqual(["=1", "'quoted'"]);
  });

  it("returns null for an unclosed quote", () => {
    expect(parseCsv('a,"b')).toBeNull();
  });
});
