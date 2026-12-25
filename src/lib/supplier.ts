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

const daysError = (value: string) => (value.trim() && !(/^\d{1,3}$/.test(value.trim()) && Number(value) <= 365) ? "Enter whole days, from 0 to 365." : undefined);

/** Rules shared by the form and the API. Only the name is required. */
export function supplierErrors(input: SupplierInput): SupplierErrors {
  const errors: SupplierErrors = {};
  const tooLong = (field: keyof SupplierInput, limit: number) => {
    if (input[field].trim().length > limit) errors[field] = `Use ${limit} characters or fewer.`;
  };

  if (!input.name.trim()) errors.name = "Enter the supplier’s name.";
  else tooLong("name", 100);
  tooLong("contactName", 100);
  // Suppliers can be abroad, so any country's number is fine.
  if (input.phone.trim() && !/^\+?[\d\s()-]{5,24}$/.test(input.phone.trim())) errors.phone = "Enter a phone number, such as +880 1712 345678.";
  if (input.email.trim()) {
    const problem = emailError(input.email);
    if (problem) errors.email = problem;
    else tooLong("email", 254);
  }
  tooLong("address", 200);
  tooLong("note", 500);
  const deliveryDays = daysError(input.deliveryDays);
  if (deliveryDays) errors.deliveryDays = deliveryDays;
  const paymentDays = daysError(input.paymentDays);
  if (paymentDays) errors.paymentDays = paymentDays;

  return errors;
}

export const priceError = (price: string) => (isPrice(price) ? undefined : "Enter a price, such as 120 or 99.50.");

const days = (count: number) => (count === 1 ? "1 day" : `${count} days`);
export const deliveryText = (count: number | null) => (count === null ? "Not set" : count === 0 ? "Same day" : days(count));
export const paymentText = (count: number | null) => (count === null ? "Not set" : count === 0 ? "At delivery" : `Within ${days(count)}`);

export const SUPPLIER_FILTER = ["q", "status", "sort", "dir", "page"] as const;
