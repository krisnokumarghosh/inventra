import type { MemberRole, ProductUnit, QuotationStatus, SupplierStatus } from "@/generated/prisma/enums";
import { isPrice } from "@/lib/product";
import { quantityError } from "@/lib/stock";

export const QUOTATION_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "PROCUREMENT_OFFICER"];
export const canEditQuotations = (role: MemberRole) => QUOTATION_EDITORS.includes(role);

export const MAX_QUOTATION_LINES = 100;

export const QUOTATION_STATUS: Record<QuotationStatus, { label: string; className: string }> = {
  OPEN: { label: "Open", className: "bg-yellow-100 text-ink" },
  ACCEPTED: { label: "Accepted", className: "bg-green-100 text-green" },
  REJECTED: { label: "Rejected", className: "bg-danger-100 text-danger" },
};

/** 12 is shown as "QT-0012". */
export const quotationCode = (number: number) => `QT-${String(number).padStart(4, "0")}`;

/** Days are YYYY-MM-DD, so comparing the text compares the days. A quotation is expired after its valid-until day. */
export const isExpired = (validUntil: string | null, today: string) => validUntil !== null && validUntil < today;

/** Only an open quotation that has not expired can be accepted. Accepting never creates a purchase order. */
export const canAccept = (status: QuotationStatus, validUntil: string | null, today: string) => status === "OPEN" && !isExpired(validUntil, today);

export const QUOTATION_FILTER = ["q", "status", "supplier", "sort", "dir", "page"] as const;

export const isDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export type QuotationRow = {
  id: string;
  number: number;
  supplier: string;
  status: QuotationStatus;
  validUntil: string | null;
  expired: boolean;
  lines: number;
};

export type QuotationList = { quotations: QuotationRow[]; total: number; page: number; pages: number };

export type QuotationDetails = {
  quotation: {
    id: string;
    number: number;
    supplier: { id: string; name: string };
    status: QuotationStatus;
    validUntil: string | null;
    expired: boolean;
    note: string | null;
    createdBy: string;
    createdAt: string;
    /** Total of the lines, not a comparable price: each quotation can cover different products. */
    total: string;
  };
  items: { productId: string; name: string; sku: string; unit: ProductUnit; quantity: string; price: string; total: string }[];
  history: { id: string; summary: string; createdAt: string; user: string }[];
};

/** Every supplier (so filters can find archived ones) and the active products. The form only offers active suppliers. */
export type QuotationOptions = {
  suppliers: { id: string; name: string; status: SupplierStatus }[];
  products: { id: string; name: string; sku: string; unit: ProductUnit }[];
};

export type QuotationComparison = {
  product: { id: string; name: string; sku: string; unit: ProductUnit };
  /** Open and unexpired offers come first, cheapest first. `cheapest` marks the first of those. */
  rows: { id: string; number: number; supplier: string; status: QuotationStatus; validUntil: string | null; expired: boolean; eligible: boolean; cheapest: boolean; unitPrice: string }[];
};

export type QuotationLineInput = { productId: string; quantity: string; price: string };
export type QuotationInput = { supplierId: string; validUntil: string; note: string; lines: QuotationLineInput[] };
export type QuotationLineErrors = Partial<Record<keyof QuotationLineInput, string>>;
export type QuotationErrors = { supplierId?: string; validUntil?: string; note?: string; lines?: string; line?: Record<string, QuotationLineErrors> };
export type SaveQuotationResult = { success: true; id: string } | { success: false; message: string; errors?: QuotationErrors };
export type QuotationStatusResult = { success: true; id: string } | { success: false; message: string };

/** Rules shared by the form and the API. `units` has the unit of every active product. Line problems are keyed by product. */
export function quotationErrors(input: QuotationInput, units: Map<string, ProductUnit>, today: string): QuotationErrors {
  const errors: QuotationErrors = {};
  if (!input.supplierId) errors.supplierId = "Choose a supplier.";
  if (!input.validUntil) errors.validUntil = "Choose the last day these prices are valid.";
  else if (!isDay(input.validUntil) || input.validUntil < today) errors.validUntil = "Choose today or a later date.";
  if (input.note.trim().length > 500) errors.note = "Use 500 characters or fewer.";

  if (input.lines.length === 0) errors.lines = "Add at least one product.";
  else if (input.lines.length > MAX_QUOTATION_LINES) errors.lines = `A quotation can have up to ${MAX_QUOTATION_LINES} products.`;
  else if (new Set(input.lines.map(({ productId }) => productId)).size !== input.lines.length) errors.lines = "Each product can be on the quotation only once.";

  for (const { productId, quantity, price } of input.lines) {
    const unit = units.get(productId);
    const line: QuotationLineErrors = {};
    if (!unit) line.productId = "This product is not active any more. Remove it.";
    const problem = quantityError(quantity, unit);
    if (problem) line.quantity = problem;
    if (!isPrice(price)) line.price = "Enter a price.";
    if (Object.keys(line).length > 0) errors.line = { ...errors.line, [productId]: line };
  }

  return errors;
}
