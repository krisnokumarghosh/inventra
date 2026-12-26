import type { MemberRole, PaymentMethod, PurchaseOrderStatus, SupplierStatus } from "@/generated/prisma/enums";

export const PAYMENT_RECORDERS: MemberRole[] = ["OWNER", "ADMIN", "FINANCE_OFFICER"];
/** Recording and voiding are the same permission. Everyone else who can open the page may only look. */
export const canRecordPayments = (role: MemberRole) => PAYMENT_RECORDERS.includes(role);

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  BANK: "Bank transfer",
  MOBILE: "Mobile money",
  CHEQUE: "Cheque",
  OTHER: "Other",
};

export const isPaymentMethod = (value: string): value is PaymentMethod => Object.hasOwn(PAYMENT_METHODS, value);

/** Only orders that were placed can be paid for. Drafts and cancelled orders cannot. */
export const PAYABLE_ORDER_STATUSES: PurchaseOrderStatus[] = ["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"];

/** "12.5" becomes 1250 cents. Null when the text is not an amount with at most 2 decimals. */
export function centsOf(value: string): bigint | null {
  const text = value.trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

/** Whole cents back to text with two decimals, such as "1250.00". */
export function moneyText(cents: bigint) {
  const negative = cents < BigInt(0);
  const absolute = negative ? -cents : cents;
  return `${negative ? "-" : ""}${absolute / BigInt(100)}.${String(absolute % BigInt(100)).padStart(2, "0")}`;
}

const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return /^20\d{2}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export type PaymentInput = { supplierId: string; purchaseOrderId: string; amount: string; method: string; reference: string; paidOn: string; note: string };
export type PaymentErrors = Partial<Record<keyof PaymentInput, string>>;

/** Rules shared by the form and the API. `today` is today where the organization is. */
export function paymentErrors(input: PaymentInput, today: string): PaymentErrors {
  const errors: PaymentErrors = {};
  if (!input.supplierId) errors.supplierId = "Choose a supplier.";

  const amount = centsOf(input.amount);
  if (amount === null || amount <= BigInt(0)) errors.amount = "Enter an amount above 0, with up to 2 decimals.";
  if (!isPaymentMethod(input.method)) errors.method = "Choose how you paid.";

  if (!isDate(input.paidOn)) errors.paidOn = "Enter the date you paid.";
  else if (input.paidOn > today) errors.paidOn = "The date cannot be in the future.";

  if (input.reference.length > 80) errors.reference = "Use 80 characters or fewer.";
  if (input.note.length > 500) errors.note = "Use 500 characters or fewer.";
  return errors;
}

/** "Recorded payment of 1250.00 to Karim Traders by bank transfer for PO-0004". */
export const paymentSummary = (verb: string, amount: string, supplier: string, method: PaymentMethod, order: string | null) =>
  `${verb} payment of ${amount} to ${supplier} by ${PAYMENT_METHODS[method].toLowerCase()}${order ? ` for ${order}` : ""}`;

export type PaymentBalance = { supplierId: string; name: string; status: SupplierStatus; goods: string; paid: string; owed: string };

export type PaymentRow = {
  id: string;
  /** "2026-12-26" */
  paidOn: string;
  supplier: { id: string; name: string };
  order: string | null;
  method: PaymentMethod;
  reference: string | null;
  amount: string;
  voided: boolean;
  voidedAt: string | null;
  recordedBy: string;
};

export type PaymentList = {
  suppliers: PaymentBalance[];
  totals: { goods: string; paid: string; owed: string };
  payments: PaymentRow[];
  total: number;
  page: number;
  pages: number;
};

/** Suppliers still owed money, and the orders that can be paid. */
export type PaymentOptions = {
  suppliers: { id: string; name: string; owed: string }[];
  orders: { id: string; supplierId: string; code: string }[];
};

export type SavePaymentResult = { success: true; id: string } | { success: false; message: string; errors?: PaymentErrors };
export type PaymentResult = { success: true; id: string } | { success: false; message: string };

export const PAYMENT_FILTER = ["q", "supplier", "method", "sort", "dir", "page"] as const;
