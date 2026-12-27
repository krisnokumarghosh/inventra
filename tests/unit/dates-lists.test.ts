import { afterEach, describe, expect, it, vi } from "vitest";
import { isDay, nextDay } from "@/lib/audit";
import { formatDateTime, formatDay } from "@/lib/date";
import { listQuery, pageOf, readFilter } from "@/lib/list";
import { fillDays, periodOf, shiftDay } from "@/lib/overview";
import { formatDay as formatPlainDay, todayIn } from "@/lib/stock";

afterEach(() => vi.useRealTimers());

describe("days", () => {
  it("accepts only real calendar days", () => {
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2026-02-29")).toBe(false);
    expect(isDay("26-1-1")).toBe(false);
    expect(nextDay("2026-12-31")).toBe("2027-01-01");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("uses the organization's format and time zone", () => {
    expect(formatDay("2026-12-31", "dmy")).toBe("31/12/2026");
    expect(formatDay("2026-12-31", "mdy")).toBe("12/31/2026");
    expect(formatDay("2026-12-31", "ymd")).toBe("2026-12-31");
    expect(formatDay("2026-12-31", "unknown")).toBe("Dec 31, 2026");
    expect(formatDay("2026-12-31T20:00:00Z", "ymd", "Asia/Dhaka")).toBe("2027-01-01");
    expect(formatDateTime("2026-12-31T20:00:00Z", "ymd", "Asia/Dhaka")).toMatch(/^2027-01-01, 2:00/);
    expect(formatPlainDay("2026-12-31")).toBe("Dec 31, 2026");
  });

  it("knows today where the organization is", () => {
    vi.useFakeTimers({ now: new Date("2026-12-26T19:00:00Z") });
    expect(todayIn("Asia/Dhaka")).toBe("2026-12-27");
    expect(todayIn("UTC")).toBe("2026-12-26");
  });
});

describe("dashboard period", () => {
  it("defaults to the last 90 days", () => {
    expect(periodOf(null, null, "2026-12-27")).toEqual({ from: "2026-09-29", to: "2026-12-27" });
  });

  it("never passes today, never runs backwards, never exceeds a year", () => {
    expect(periodOf("2027-01-01", "2027-01-02", "2026-12-27").to).toBe("2026-12-27");
    expect(periodOf("2026-12-20", "2026-12-10", "2026-12-27").from).toBe("2026-09-12");
    expect(periodOf("2000-01-01", null, "2026-12-27").from).toBe("2025-12-27");
    expect(periodOf("2026-02-30", "junk", "2026-12-27")).toEqual({ from: "2026-09-29", to: "2026-12-27" });
  });

  it("fills quiet days with zeros", () => {
    const days = fillDays({ from: "2026-12-25", to: "2026-12-27", activity: [{ date: "2026-12-26", in: 2, out: 1 }] });
    expect(days).toEqual([{ date: "2026-12-25", in: 0, out: 0 }, { date: "2026-12-26", in: 2, out: 1 }, { date: "2026-12-27", in: 0, out: 0 }]);
  });
});

describe("list paging", () => {
  it("keeps the page between the first and last", () => {
    expect(pageOf(null, 0)).toEqual({ page: 1, pages: 1, skip: 0, take: 10 });
    expect(pageOf("99", 25)).toEqual({ page: 3, pages: 3, skip: 20, take: 10 });
    expect(pageOf("-4", 25).page).toBe(1);
    expect(pageOf("2.9", 25).page).toBe(2);
    expect(pageOf("abc", 25).page).toBe(1);
  });

  it("only accepts the offered page sizes", () => {
    expect(pageOf("1", 100, 25).take).toBe(25);
    expect(pageOf("1", 100, 100000).take).toBe(10);
  });

  it("reads and writes the address", () => {
    expect(readFilter(["q", "page"], { q: ["a", "b"], other: "x" })).toEqual({ q: "a", page: "" });
    expect(listQuery({ q: "honey", page: "" })).toBe("?q=honey");
    expect(listQuery({ q: "" })).toBe("");
  });
});
