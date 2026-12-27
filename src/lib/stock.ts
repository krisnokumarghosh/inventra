import type { AdjustmentKind, AdjustmentReason, MemberRole, ProductUnit, StockCondition, StockMovementType } from "@/generated/prisma/enums";
import { unitOf } from "@/lib/product";

export const STOCK_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "INVENTORY_MANAGER"];
export const canChangeStock = (role: MemberRole) => STOCK_EDITORS.includes(role);

/** Stock that expires within this many days is shown as expiring soon. */
export const EXPIRY_WARNING_DAYS = 30;

/** These are only sold whole. The other units can be split, such as 2.5 kg. */
const WHOLE_UNITS: ProductUnit[] = ["PIECE", "PAIR", "PACK", "BOX"];

export type StockLevel = "ok" | "low" | "out";

/** Quantities are text, so no decimals are lost on the way. */
export type Quantities = { available: string; reserved: string; damaged: string; quarantined: string; inTransit: string; expired: string };

export type StockItem = {
  id: string;
  name: string;
  sku: string;
  image: string | null;
  unit: ProductUnit;
  /** For the whole organization, also when the list shows one warehouse. */
  level: StockLevel;
  expiring: boolean;
  quantities: Quantities;
  places: { name: string; available: string; bins: string[] }[];
};

export type StockCounts = { inStock: number; low: number; out: number; expiring: number };
export type StockList = { items: StockItem[]; total: number; page: number; pages: number; counts: StockCounts };

export type StockDetails = {
  product: { id: string; name: string; sku: string; image: string | null; unit: ProductUnit; minStock: string; tracksExpiry: boolean; archived: boolean };
  level: StockLevel;
  totals: Quantities;
  rows: { id: string; warehouse: string; bin: string | null; batchNumber: string; expiryDate: string | null; expired: boolean; expiring: boolean; quantities: Quantities }[];
  movements: {
    id: string;
    type: StockMovementType;
    condition: StockCondition;
    /** Number of the delivery, such as "GRN-0003", when it came from a supplier. */
    delivery: string | null;
    /** Such as "TR-0003", when it moved between warehouses. */
    transfer: string | null;
    /** Such as "DN-0003", when it left for a customer. */
    dispatch: string | null;
    /** Why, when a person adjusted the stock. */
    adjustment: { kind: AdjustmentKind; reason: AdjustmentReason; note: string | null } | null;
    warehouse: string;
    batchNumber: string;
    quantity: string;
    balance: string;
    user: string;
    createdAt: string;
  }[];
};

/** What the "Add opening stock" form can choose from. */
export type StockOptions = {
  products: { id: string; name: string; sku: string; unit: ProductUnit; tracksExpiry: boolean }[];
  warehouses: { id: string; name: string }[];
};

export type OpeningInput = { productId: string; warehouseId: string; quantity: string; batchNumber: string; expiryDate: string };
export type OpeningErrors = Partial<Record<keyof OpeningInput, string>>;
export type AddStockResult = { success: true } | { success: false; message: string; errors?: OpeningErrors };

const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** What is wrong with a typed quantity, if anything. */
export function quantityError(value: string, unit: ProductUnit | undefined, allowZero = false) {
  const quantity = value.trim();
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(quantity) || (!allowZero && Number(quantity) === 0)) return allowZero ? "Enter a number, 0 or more." : "Enter a number above 0.";
  if (unit && WHOLE_UNITS.includes(unit) && !Number.isInteger(Number(quantity))) return `Enter a whole number. A ${unitOf(unit).label.toLowerCase()} cannot be split.`;
}

/** Rules shared by the form and the API. Leave `product` out while none is chosen. */
export function openingErrors(input: OpeningInput, product?: { unit: ProductUnit; tracksExpiry: boolean }): OpeningErrors {
  const errors: OpeningErrors = {};

  if (!product) errors.productId = "Choose a product.";
  if (!input.warehouseId) errors.warehouseId = "Choose a warehouse.";
  const problem = quantityError(input.quantity, product?.unit);
  if (problem) errors.quantity = problem;
  if (product?.tracksExpiry) {
    if (!/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(input.batchNumber.trim())) errors.batchNumber = "Use up to 40 letters, numbers and dashes, with no spaces.";
    if (!isDate(input.expiryDate)) errors.expiryDate = "Enter the expiry date.";
  }

  return errors;
}

/** "1240.5" becomes "1,240.5". */
export const formatQuantity = (value: string) => new Intl.NumberFormat("en", { maximumFractionDigits: 3 }).format(Number(value));

/** "+5" or "−3". */
export const formatChange = (value: string) => (Number(value) > 0 ? "+" : "−") + formatQuantity(String(Math.abs(Number(value))));

/** A date without a time, so no time zone may move it to another day. */
export const formatDay = (value: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));

/** Today where the organization is, as "2026-12-26". */
export const todayIn = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const STOCK_FILTER = ["q", "category", "warehouse", "level", "sort", "dir", "page"] as const;
