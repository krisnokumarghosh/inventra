import type { MemberRole, ProductUnit } from "@/generated/prisma/enums";
import { DATE_FORMATS } from "@/lib/date";
import { organizationErrors, type OrganizationInput } from "@/lib/organization";
import { PRODUCT_UNITS } from "@/lib/product";

/** Only the owner and admins may change the organization's settings. */
export const SETTINGS_EDITORS: MemberRole[] = ["OWNER", "ADMIN"];
export const canEditSettings = (role: MemberRole) => SETTINGS_EDITORS.includes(role);

/** Shown next to the currency field once it is locked. */
export const CURRENCY_LOCK_REASON =
  "Locked because this organization already has products, orders, quotations or payments. Changing the currency would relabel those amounts without converting them.";

/** How the organization works, on top of what it gave when it was created. Percentages are text, such as "7.5". */
export type Preferences = {
  dateFormat: string;
  /** Sales tax added on top of order totals, as a percentage. */
  taxRate: string;
  /** Preselected for a new product. Empty means none. */
  defaultUnit: ProductUnit | "";
  /** Yearly cost of keeping stock, as a percentage of its value. */
  holdingRate: string;
  /** When on, stock corrections wait for an owner or admin. */
  adjustmentApproval: boolean;
};

export type SettingsInput = OrganizationInput & Preferences;
export type SettingsErrors = Partial<Record<keyof SettingsInput, string>>;

/** What every member's pages need, whatever their role. */
export type DisplaySettings = Pick<Preferences, "dateFormat" | "taxRate" | "defaultUnit"> & { logo: string | null };

/** A percentage from 0 to 100 with up to 2 decimals. */
const isPercent = (value: string) => /^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100;

/** Rules shared by the form and the API. */
export function settingsErrors(input: SettingsInput): SettingsErrors {
  const errors: SettingsErrors = organizationErrors(input);
  if (!DATE_FORMATS.some(({ value }) => value === input.dateFormat)) errors.dateFormat = "Choose a date format.";
  if (input.defaultUnit && !PRODUCT_UNITS.some(({ value }) => value === input.defaultUnit)) errors.defaultUnit = "Choose a unit.";
  for (const field of ["taxRate", "holdingRate"] as const) {
    if (!isPercent(input[field])) errors[field] = "Enter a percentage from 0 to 100, such as 7.5.";
  }
  return errors;
}

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
/** Kept small: the logo is stored as text in the organization's row and sent with every dashboard page. */
export const MAX_LOGO_BYTES = 100 * 1024;
export const LOGO_RULE = "Use a PNG, JPG or WebP image of 100 KB or less.";

/** Names used in the audit trail, in the order the form shows them. */
export const SETTINGS_FIELD_LABELS: Record<keyof SettingsInput, string> = {
  name: "name",
  businessType: "business type",
  email: "business email",
  currency: "currency",
  timezone: "time zone",
  brandColor: "brand color",
  dateFormat: "date format",
  taxRate: "tax rate",
  defaultUnit: "default unit",
  holdingRate: "holding cost rate",
  adjustmentApproval: "stock adjustment approval",
};

/** What the settings page loads, and what a save sends back. */
export type SettingsDetails = SettingsInput & {
  /** What people type to ask to join. */
  id: string;
  /** True once any product, order, quotation or payment exists. Then the currency cannot change. */
  currencyLocked: boolean;
};

export type SettingsResult = { success: true } | { success: false; message: string; errors?: SettingsErrors };

/** The fields whose values differ between two sets of settings, in form order. */
export function changedFields(before: SettingsInput, after: SettingsInput): (keyof SettingsInput)[] {
  return (Object.keys(SETTINGS_FIELD_LABELS) as (keyof SettingsInput)[]).filter((field) => before[field] !== after[field]);
}

/** The zone's current offset, such as "GMT+6". */
function timezoneOffset(timeZone: string) {
  const offset = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "shortOffset" })
    .formatToParts()
    .find((part) => part.type === "timeZoneName")?.value;
  return offset ?? "";
}

/** Time zones for the dropdown, with the default ones first. Listed on the server so the browser's list cannot differ. */
export function timeZoneOptions() {
  return [...new Set(["Asia/Dhaka", "UTC", ...Intl.supportedValuesOf("timeZone")])].map((value) => ({
    value,
    label: value.replaceAll("_", " "),
    note: timezoneOffset(value),
  }));
}
