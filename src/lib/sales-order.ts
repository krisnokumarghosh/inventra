import type { ReturnStatus } from "@/generated/prisma/enums";
import type { MemberRole, ProductUnit, SalesOrderStatus } from "@/generated/prisma/enums";
import { isPrice } from "@/lib/product";
import type { OrderTax } from "@/lib/purchase-order";
import { quantityError } from "@/lib/stock";

export const SALES_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "SALES_MANAGER"];
export const canEditSalesOrders = (role: MemberRole) => SALES_EDITORS.includes(role);

export const MAX_SALES_LINES = 100;

export const SALES_STATUS: Record<SalesOrderStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-mist text-ink" },
  CONFIRMED: { label: "Confirmed", className: "bg-green-100 text-green" },
  PARTIALLY_SENT: { label: "Partly sent", className: "bg-green-100 text-green" },
  SENT: { label: "Sent", className: "bg-green-100 text-green" },
  CANCELLED: { label: "Cancelled", className: "bg-danger-100 text-danger" },
};

export type SalesAction = "confirm" | "reserve" | "cancel";

export const SALES_ACTIONS: Record<SalesAction, { from: SalesOrderStatus[]; done: string }> = {
  confirm: { from: ["DRAFT"], done: "Confirmed" },
  reserve: { from: ["CONFIRMED", "PARTIALLY_SENT"], done: "Reserved more stock for" },
  cancel: { from: ["DRAFT", "CONFIRMED", "PARTIALLY_SENT"], done: "Cancelled" },
};

/** 3 is shown as "SO-0003". */
export const salesCode = (number: number) => `SO-${String(number).padStart(4, "0")}`;

export type SalesOrderList = {
  orders: { id: string; number: number; customer: string; status: SalesOrderStatus; backorder: boolean; dueDate: string | null; createdAt: string; total: string }[];
  total: number;
  page: number;
  pages: number;
};

export type SalesOrderDetails = {
  order: {
    id: string;
    number: number;
    warehouse: { id: string; name: string };
    customerName: string;
    customerPhone: string | null;
    status: SalesOrderStatus;
    dueDate: string | null;
    note: string | null;
    createdBy: string;
    createdAt: string;
    /** Of the lines, before tax. */
    total: string;
    tax: OrderTax | null;
  };
  /** `held` is reserved for this order, `sent` has left, `backorder` is the rest. */
  items: { productId: string; name: string; sku: string; image: string | null; unit: ProductUnit; quantity: string; price: string; total: string; held: string; sent: string; backorder: string; batches: string[] }[];
  history: { id: string; summary: string; user: string; createdAt: string }[];
  /** Customer returns of this order. Empty for roles that may not see returns. */
  returns: { id: string; number: number; status: ReturnStatus; createdAt: string }[];
};

export type SalesOptions = {
  warehouses: { id: string; name: string }[];
  /** `available` is per warehouse id: what can be held today. */
  products: { id: string; name: string; sku: string; unit: ProductUnit; price: string; available: Record<string, string> }[];
};

export type SalesLineInput = { productId: string; quantity: string; price: string };
export type SalesOrderInput = { customerName: string; customerPhone: string; warehouseId: string; dueDate: string; note: string; lines: SalesLineInput[] };
export type SalesOrderErrors = Partial<Record<"customerName" | "customerPhone" | "warehouseId" | "dueDate" | "note", string>> & {
  lines?: string;
  line?: Record<string, { quantity?: string; price?: string }>;
};
export type SaveSalesOrderResult = { success: true; id: string } | { success: false; message: string; errors?: SalesOrderErrors };

const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** Rules shared by the form and the API. `units` holds the products that can be sold. */
export function salesOrderErrors(input: SalesOrderInput, units: Map<string, ProductUnit>, today: string): SalesOrderErrors {
  const errors: SalesOrderErrors = {};
  const name = input.customerName.trim();
  if (!name || name.length > 120) errors.customerName = "Enter the customer's name, up to 120 characters.";
  if (input.customerPhone && !/^[+\d][\d\s()-]{4,29}$/.test(input.customerPhone.trim())) errors.customerPhone = "Enter a phone number, or leave it empty.";
  if (!input.warehouseId) errors.warehouseId = "Choose a warehouse.";
  if (input.dueDate && (!isDate(input.dueDate) || input.dueDate < today)) errors.dueDate = "Choose today or a later date.";
  if (input.note.trim().length > 500) errors.note = "Use 500 characters or fewer.";

  if (input.lines.length === 0) errors.lines = "Add at least one product.";
  else if (input.lines.length > MAX_SALES_LINES) errors.lines = `Use ${MAX_SALES_LINES} lines or fewer.`;
  else if (new Set(input.lines.map(({ productId }) => productId)).size !== input.lines.length) errors.lines = "Each product can be listed only once.";

  for (const { productId, quantity, price } of input.lines) {
    const unit = units.get(productId);
    const found = {
      quantity: unit ? quantityError(quantity, unit) : "This product can no longer be sold. Remove it.",
      price: isPrice(price) ? undefined : "Enter a price, such as 120 or 99.50.",
    };
    if (found.quantity || found.price) errors.line = { ...errors.line, [productId]: found };
  }

  return errors;
}

export const SALES_FILTER = ["q", "status", "sort", "dir", "page"] as const;

export type ReservationList = {
  reservations: { id: string; orderId: string; number: number; customer: string; product: string; unit: ProductUnit; batchNumber: string; expiryDate: string | null; expired: boolean; warehouse: string; quantity: string; createdAt: string }[];
  total: number;
  page: number;
  pages: number;
};

export const RESERVATION_FILTER = ["q", "sort", "dir", "page"] as const;
