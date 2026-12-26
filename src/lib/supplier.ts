import type { MemberRole, ProductUnit, SupplierStatus } from "@/generated/prisma/enums";
import { isPrice } from "@/lib/product";
import { emailError } from "@/lib/validation";

export const SUPPLIER_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "PROCUREMENT_OFFICER"];
export const canEditSuppliers = (role: MemberRole) => SUPPLIER_EDITORS.includes(role);

export type Supplier = {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  note: string | null;
  deliveryDays: number | null;
  paymentDays: number | null;
  status: SupplierStatus;
};

export type SupplierList = { suppliers: (Supplier & { productCount: number })[]; total: number; page: number; pages: number };

/** One product a supplier sells. Prices are text, so no decimals are lost on the way. */
export type SupplierPrice = {
  product: { id: string; name: string; sku: string; image: string | null; unit: ProductUnit; archived: boolean };
  price: string;
  /** The cheapest other active supplier of the same product. */
  rival: { id: string; name: string; price: string } | null;
};

export type SupplierProductOption = { id: string; name: string; sku: string; unit: ProductUnit };

/** `options` holds the products that can still be added. It is empty for roles that may only look. */
export type SupplierDetails = { supplier: Supplier; prices: SupplierPrice[]; options: SupplierProductOption[] };

export type SupplierInput = {
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  note: string;
  deliveryDays: string;
  paymentDays: string;
};

export type SupplierErrors = Partial<Record<keyof SupplierInput, string>>;
export type SaveSupplierResult = { success: true } | { success: false; message: string; errors?: SupplierErrors };

export type PriceErrors = { productId?: string; price?: string };
export type SavePriceResult = { success: true } | { success: false; message: string; errors?: PriceErrors };

export const PHONE_MIN_DIGITS = 7;
/** The longest phone number any country uses. */
export const PHONE_MAX_DIGITS = 15;
export const MAX_DAYS = 365;

const PHONE_ERROR = `Use ${PHONE_MIN_DIGITS} to ${PHONE_MAX_DIGITS} digits, such as +880 1712 345678.`;
const DAYS_ERROR = `Enter whole days, from 0 to ${MAX_DAYS}.`;

const digitsIn = (value: string) => value.replace(/\D/g, "").length;
// Suppliers can be abroad, so any country's number is fine.
const isPhoneText = (value: string) => /^\+?[\d ()-]{0,25}$/.test(value) && digitsIn(value) <= PHONE_MAX_DIGITS;
const isDaysText = (value: string) => /^\d{0,3}$/.test(value) && Number(value) <= MAX_DAYS;

/** Problem with text while it is being typed, such as a letter in a number. Unfinished numbers are fine. */
export function typingError(field: keyof SupplierInput, value: string) {
  if (field === "phone" && !isPhoneText(value.trim())) return PHONE_ERROR;
  if ((field === "deliveryDays" || field === "paymentDays") && !isDaysText(value)) return DAYS_ERROR;
}

/** Rules shared by the form and the API. Everything except the note is required. */
export function supplierErrors(input: SupplierInput): SupplierErrors {
  const errors: SupplierErrors = {};
  const tooLong = (field: keyof SupplierInput, limit: number) => {
    if (input[field].trim().length > limit) errors[field] = `Use ${limit} characters or fewer.`;
  };

  if (!input.name.trim()) errors.name = "Enter the supplier’s name.";
  else tooLong("name", 100);
  if (!input.contactName.trim()) errors.contactName = "Enter who you talk to.";
  else tooLong("contactName", 100);
  const phone = input.phone.trim();
  if (!phone) errors.phone = "Enter the supplier’s phone number.";
  else if (!isPhoneText(phone) || digitsIn(phone) < PHONE_MIN_DIGITS) errors.phone = PHONE_ERROR;
  if (!input.email.trim()) errors.email = "Enter the supplier’s email address.";
  else if (emailError(input.email)) errors.email = emailError(input.email);
  else tooLong("email", 254);
  if (!input.address.trim()) errors.address = "Enter the supplier’s address.";
  else tooLong("address", 200);
  for (const field of ["deliveryDays", "paymentDays"] as const) {
    const days = input[field].trim();
    if (!days || !isDaysText(days)) errors[field] = DAYS_ERROR;
  }
  tooLong("note", 500);

  return errors;
}

export const priceError = (price: string) => (isPrice(price) ? undefined : "Enter a price, such as 120 or 99.50.");

const days = (count: number) => (count === 1 ? "1 day" : `${count} days`);
export const deliveryText = (count: number | null) => (count === null ? "Not set" : count === 0 ? "Same day" : days(count));
export const paymentText = (count: number | null) => (count === null ? "Not set" : count === 0 ? "At delivery" : `Within ${days(count)}`);

export const SUPPLIER_FILTER = ["q", "status", "sort", "dir", "page"] as const;
