import { describe, expect, it, vi } from "vitest";
import { firstInvalid } from "@/lib/focus";
import { BRAND_COLORS, organizationErrors, textOnColor } from "@/lib/organization";
import * as product from "@/lib/product";
import { canEditSettings, changedFields, settingsErrors, timeZoneOptions, type SettingsInput } from "@/lib/settings";
import { canEditSuppliers, deliveryText, paymentText, priceError, supplierErrors, typingError } from "@/lib/supplier";
import { setTheme, THEME_SCRIPT } from "@/lib/theme";
import { afterSignIn, emailError, nameError, numberTypingError, passwordError, phoneError, phoneTypingError } from "@/lib/validation";

const goodProduct: product.ProductInput = {
  name: "Soap", sku: "SOAP-1", barcode: "1234", description: "", image: "", categoryId: "", unit: "PIECE", costPrice: "10", sellingPrice: "12.50",
  minStock: "1", maxStock: "5", tracksExpiry: false, tracksSerial: false, parentId: "", variantLabel: "",
};

describe("products", () => {
  it("accepts a good product and reports each problem", () => {
    expect(product.productErrors(goodProduct)).toEqual({});
    const errors = product.productErrors({ ...goodProduct, name: "", sku: "a b", barcode: "1", description: "x".repeat(1001), image: "http://evil/x.png", unit: "TON", costPrice: "-1", sellingPrice: "", minStock: "x", maxStock: "y" });
    expect(Object.keys(errors).sort()).toEqual(["barcode", "costPrice", "description", "image", "maxStock", "minStock", "name", "sellingPrice", "sku", "unit"]);
    expect(product.productErrors({ ...goodProduct, maxStock: "0.5" }).maxStock).toContain("lower than minimum");
    expect(product.productErrors({ ...goodProduct, name: "n".repeat(121) })).toHaveProperty("name");
    expect(product.productErrors({ ...goodProduct, parentId: "p" })).toHaveProperty("variantLabel");
    expect(product.productErrors({ ...goodProduct, variantLabel: "v".repeat(61) })).toHaveProperty("variantLabel");
    expect(product.productErrors({ ...goodProduct, unit: "LITRE", tracksSerial: true }).unit).toContain("sold whole");
  });

  it("hides cost from sales and warehouse managers", () => {
    expect(product.canSeeCost("SALES_MANAGER")).toBe(false);
    expect(product.canSeeCost("WAREHOUSE_MANAGER")).toBe(false);
    expect(product.canSeeCost("FINANCE_OFFICER")).toBe(true);
    expect(product.canEditProducts("VIEWER")).toBe(false);
  });

  it("only stores our photos or Lummi links", () => {
    expect(product.productImage(product.PRODUCT_PHOTOS[0].src)).toBe(product.PRODUCT_PHOTOS[0].src);
    expect(product.productImage("https://assets.lummi.ai/assets/abc?w=9999")).toBe("https://assets.lummi.ai/assets/abc?auto=format&w=800");
    expect(product.productImage("https://assets.lummi.ai.evil.com/assets/abc")).toBeNull();
  });

  it("checks packs and category names", () => {
    expect(product.packNameError("")).toBeDefined();
    expect(product.packNameError("x".repeat(31))).toBeDefined();
    expect(product.packNameError("Carton")).toBeUndefined();
    expect(product.packFactorError("1", "PIECE")).toBeDefined();
    expect(product.packFactorError("2.5", "PIECE")).toContain("whole");
    expect(product.packFactorError("2.5", "KILOGRAM")).toBeUndefined();
    expect(product.categoryNameError(" ")).toBeTruthy();
    expect(product.categoryNameError("x".repeat(61))).toBeTruthy();
    expect(product.categoryNameError("Drinks")).toBeNull();
  });

  it("formats money and sorts categories under their parent", () => {
    expect(product.formatMoney("1234.5", "USD")).toBe("$1,234.50");
    const categories = [
      { id: "2", name: "Juice", parentId: "1", productCount: 0 },
      { id: "1", name: "Drinks", parentId: null, productCount: 0 },
    ];
    expect(product.categoryOptions(categories).map((option) => option.label)).toEqual(["Drinks", "Drinks → Juice"]);
    expect(product.priceTypingError("12.")).toBeUndefined();
    expect(product.quantityTypingError("a")).toBeDefined();
    expect(product.unitOf("BOX").note).toBe("box");
  });
});

describe("account forms", () => {
  it("checks name, email, phone and password", () => {
    expect(nameError(" ")).toBeDefined();
    expect(nameError("n".repeat(101))).toBeDefined();
    expect(emailError("")).toBeDefined();
    expect(emailError("a@b")).toBeDefined();
    expect(emailError("a@b.co")).toBeUndefined();
    expect(phoneError("")).toBeUndefined();
    expect(phoneError("01712345678")).toBeUndefined();
    expect(phoneError("123")).toBeDefined();
    expect(phoneTypingError("017")).toBeUndefined();
    expect(phoneTypingError("01a")).toBeDefined();
    expect(passwordError("")).toBeDefined();
    expect(passwordError("1234567")).toContain("8");
    expect(passwordError("x".repeat(129))).toContain("128");
    expect(passwordError("12345678")).toBeUndefined();
    expect(numberTypingError("1.234", 9, 2)).toBeDefined();
  });

  it("only redirects back to an invitation after sign-in", () => {
    const invite = `/invite/${"a".repeat(43)}`;
    expect(afterSignIn(`?next=${invite}`)).toBe(invite);
    expect(afterSignIn("?next=https://evil.example")).toBe("/onboarding");
    expect(afterSignIn("?next=//evil.example")).toBe("/onboarding");
    expect(afterSignIn("")).toBe("/onboarding");
  });
});

describe("organization and settings", () => {
  const input: SettingsInput = {
    name: "Acme", businessType: "RETAILER", email: "a@acme.co", currency: "BDT", timezone: "Asia/Dhaka", brandColor: BRAND_COLORS[0].value,
    dateFormat: "medium", taxRate: "7.5", defaultUnit: "", holdingRate: "20", adjustmentApproval: false,
  };

  it("validates", () => {
    expect(settingsErrors(input)).toEqual({});
    const bad = settingsErrors({ ...input, name: "", businessType: "X", email: "x", currency: "XXX", timezone: "Mars/Base", brandColor: "red", dateFormat: "x", defaultUnit: "TON" as never, taxRate: "101", holdingRate: "-1" });
    expect(Object.keys(bad)).toHaveLength(10);
    expect(organizationErrors({ ...input, name: "n".repeat(101), email: `${"a".repeat(250)}@b.co`, timezone: "" })).toEqual({ name: expect.any(String), email: expect.any(String), timezone: expect.any(String) });
    expect(canEditSettings("ADMIN")).toBe(true);
    expect(canEditSettings("VIEWER")).toBe(false);
  });

  it("lists what changed", () => {
    expect(changedFields(input, { ...input, taxRate: "5", name: "B" })).toEqual(["name", "taxRate"]);
  });

  it("offers time zones with the default first", () => {
    expect(timeZoneOptions()[0]).toMatchObject({ value: "Asia/Dhaka", note: "GMT+6" });
  });

  it("picks readable text on a brand colour", () => {
    expect(textOnColor("#005a46")).toBe("text-white");
    expect(textOnColor("#ffc800")).toBe("text-night");
  });
});

describe("suppliers", () => {
  const input = { name: "K", contactName: "A", phone: "+880 1712 345678", email: "k@x.co", address: "Dhaka", note: "", deliveryDays: "3", paymentDays: "0" };

  it("validates", () => {
    expect(supplierErrors(input)).toEqual({});
    const empty = supplierErrors({ name: "", contactName: "", phone: "", email: "", address: "", note: "n".repeat(501), deliveryDays: "", paymentDays: "366" });
    expect(Object.keys(empty)).toHaveLength(8);
    expect(supplierErrors({ ...input, phone: "123", email: "bad", name: "n".repeat(101) })).toEqual({ name: expect.any(String), phone: expect.any(String), email: expect.any(String) });
    expect(typingError("phone", "abc")).toBeDefined();
    expect(typingError("deliveryDays", "1a")).toBeDefined();
    expect(typingError("name", "abc")).toBeUndefined();
    expect(priceError("x")).toBeDefined();
    expect(canEditSuppliers("FINANCE_OFFICER")).toBe(false);
  });

  it("words delivery and payment days", () => {
    expect([deliveryText(null), deliveryText(0), deliveryText(1), deliveryText(3)]).toEqual(["Not set", "Same day", "1 day", "3 days"]);
    expect([paymentText(null), paymentText(0), paymentText(30)]).toEqual(["Not set", "At delivery", "Within 30 days"]);
  });
});

describe("small browser helpers", () => {
  it("finds the first invalid field, else the fallback", () => {
    const form = (found: Record<string, string>) => ({ querySelector: (selector: string) => found[selector] ?? null }) as unknown as HTMLElement;
    const invalid = "[aria-invalid='true'], [data-invalid] button";
    expect(firstInvalid(form({ [invalid]: "field" }))).toBe("field");
    expect(firstInvalid(form({ "#add": "add" }), "#add")).toBe("add");
    expect(firstInvalid(form({}))).toBeNull();
  });

  it("applies and saves the theme, even when storage is blocked", () => {
    const set = vi.fn();
    const save = vi.fn(() => {
      throw new Error("blocked");
    });
    vi.stubGlobal("document", { documentElement: { setAttribute: set } });
    vi.stubGlobal("localStorage", { setItem: save });
    expect(() => setTheme("dark")).not.toThrow();
    expect(set).toHaveBeenCalledWith("data-theme", "dark");
    expect(save).toHaveBeenCalledWith("theme", "dark");
    vi.unstubAllGlobals();
    expect(THEME_SCRIPT).toContain("prefers-color-scheme");
  });
});
