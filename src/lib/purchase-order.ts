import type { MemberRole, ProductUnit, PurchaseOrderStatus } from "@/generated/prisma/enums";
import { isPrice } from "@/lib/product";
import { quantityError } from "@/lib/stock";

export const PURCHASE_ORDER_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "PROCUREMENT_OFFICER"];
export const canEditPurchaseOrders = (role: MemberRole) => PURCHASE_ORDER_EDITORS.includes(role);

export const MAX_ORDER_LINES = 100;

export const ORDER_STATUS: Record<PurchaseOrderStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-mist text-ink" },
  ORDERED: { label: "Ordered", className: "bg-yellow-100 text-ink" },
  PARTIALLY_RECEIVED: { label: "Partly received", className: "bg-lime-100 text-lime-700" },
  RECEIVED: { label: "Received", className: "bg-green-100 text-green" },
  CANCELLED: { label: "Cancelled", className: "bg-danger-100 text-danger" },
};

/** What each status may become. */
export const NEXT_STATUS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  DRAFT: ["ORDERED", "CANCELLED"],
  ORDERED: ["CANCELLED"],
  // "Close order": the rest is not coming.
  PARTIALLY_RECEIVED: ["RECEIVED"],
  RECEIVED: [],
  CANCELLED: [],
};

/** 12 is shown as "PO-0012". */
export const orderCode = (number: number) => `PO-${String(number).padStart(4, "0")}`;

/**
 * Money on orders: each line is quantity × price, rounded half up to 2 decimals, and the total is the sum of the lines.
 * Counted in whole numbers (thousandths × cents), so nothing is lost. Returns cents.
 */
export function lineCents(quantity: string, price: string) {
  const scaled = (value: string, decimals: number) => {
    const [whole, fraction = ""] = value.trim().split(".");
    return BigInt((whole || "0") + fraction.padEnd(decimals, "0").slice(0, decimals));
  };
  return (scaled(quantity, 3) * scaled(price, 2) + BigInt(500)) / BigInt(1000);
}

export function totalOf(lines: { quantity: string; price: string }[]) {
  const cents = lines.reduce((sum, { quantity, price }) => sum + lineCents(quantity, price), BigInt(0));
  return `${cents / BigInt(100)}.${String(cents % BigInt(100)).padStart(2, "0")}`;
}

/** Sales tax on an order, added on top of its line total. */
export type OrderTax = { rate: string; amount: string; total: string };

/**
 * The line prices are before tax. Tax is the line total × the organization's current rate, rounded half up to 2 decimals.
 * It is only shown: it is not stored on the order and does not change product cost or COGS. Null when the rate is 0.
 */
export function taxOf(subtotal: string, rate: string): OrderTax | null {
  if (Number(rate) === 0) return null;
  const cents = lineCents("1", subtotal);
  const amount = (cents * lineCents("1", rate) + BigInt(5000)) / BigInt(10000);
  const money = (value: bigint) => `${value / BigInt(100)}.${String(value % BigInt(100)).padStart(2, "0")}`;
  return { rate, amount: money(amount), total: money(cents + amount) };
}

export type PurchaseOrderList = {
  orders: { id: string; number: number; supplier: string; status: PurchaseOrderStatus; expectedDate: string | null; createdAt: string; lines: number; total: string }[];
  total: number;
  page: number;
  pages: number;
};

export type PurchaseOrderDetails = {
  order: {
    id: string;
    number: number;
    supplier: { id: string; name: string };
    status: PurchaseOrderStatus;
    expectedDate: string | null;
    note: string | null;
    createdBy: string;
    createdAt: string;
    orderedAt: string | null;
    /** Of the lines, before tax. */
    total: string;
    tax: OrderTax | null;
  };
  /** `received` counts damaged goods too: they were delivered. */
  items: { productId: string; name: string; sku: string; image: string | null; unit: ProductUnit; quantity: string; received: string; price: string; total: string }[];
  history: { id: string; summary: string; createdAt: string; user: string }[];
  /** Goods sent back to the supplier. Empty for roles that may not see returns. */
  returns: { id: string; number: number; createdAt: string }[];
};

/** Active suppliers and what each one sells, for the order form. */
export type PurchaseOrderOptions = {
  suppliers: {
    id: string;
    name: string;
    deliveryDays: number | null;
    /** `suggested` is filled for products that are running low. */
    products: { id: string; name: string; sku: string; unit: ProductUnit; price: string; suggested: string | null }[];
  }[];
};

export type OrderLineInput = { productId: string; quantity: string; price: string };
export type PurchaseOrderInput = { supplierId: string; expectedDate: string; note: string; lines: OrderLineInput[] };
export type OrderLineErrors = Partial<Record<keyof OrderLineInput, string>>;
export type PurchaseOrderErrors = { supplierId?: string; expectedDate?: string; note?: string; lines?: string; line?: Record<string, OrderLineErrors> };
export type SavePurchaseOrderResult = { success: true; id: string } | { success: false; message: string; errors?: PurchaseOrderErrors };

const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** Rules shared by the form and the API. `units` has the unit of every product the supplier sells. Line problems are keyed by product. */
export function purchaseOrderErrors(input: PurchaseOrderInput, units: Map<string, ProductUnit>, today: string): PurchaseOrderErrors {
  const errors: PurchaseOrderErrors = {};
  if (!input.supplierId) errors.supplierId = "Choose a supplier.";
  if (input.expectedDate && (!isDate(input.expectedDate) || input.expectedDate < today)) errors.expectedDate = "Choose today or a later date.";
  if (input.note.trim().length > 500) errors.note = "Use 500 characters or fewer.";

  if (input.lines.length === 0) errors.lines = "Add at least one product.";
  else if (input.lines.length > MAX_ORDER_LINES) errors.lines = `An order can have up to ${MAX_ORDER_LINES} products.`;
  else if (new Set(input.lines.map(({ productId }) => productId)).size !== input.lines.length) errors.lines = "Each product can be on the order only once.";

  for (const { productId, quantity, price } of input.lines) {
    const unit = units.get(productId);
    const line: OrderLineErrors = {};
    if (!unit) line.productId = "This supplier does not sell this product any more. Remove it.";
    const problem = quantityError(quantity, unit);
    if (problem) line.quantity = problem;
    if (!isPrice(price)) line.price = "Enter a price.";
    if (Object.keys(line).length > 0) errors.line = { ...errors.line, [productId]: line };
  }

  return errors;
}

export const PURCHASE_ORDER_FILTER = ["q", "status", "sort", "dir", "page"] as const;
