import type { MemberRole } from "@/generated/prisma/enums";
import type { OrganizationInput, OrganizationErrors } from "@/lib/organization";

/** Only the owner and admins may change the organization's settings. */
export const SETTINGS_EDITORS: MemberRole[] = ["OWNER", "ADMIN"];
export const canEditSettings = (role: MemberRole) => SETTINGS_EDITORS.includes(role);

/** Shown next to the currency field once it is locked. */
export const CURRENCY_LOCK_REASON =
  "Locked because this organization already has products, orders, quotations or payments. Changing the currency would relabel those amounts without converting them.";

/** Names used in the audit trail, in the order the form shows them. */
export const SETTINGS_FIELD_LABELS: Record<keyof OrganizationInput, string> = {
  name: "name",
  businessType: "business type",
  email: "business email",
  currency: "currency",
  timezone: "time zone",
  brandColor: "brand color",
};

/** What the settings page loads, and what a save sends back. */
export type SettingsDetails = OrganizationInput & {
  /** What people type to ask to join. */
  id: string;
  /** True once any product, order, quotation or payment exists. Then the currency cannot change. */
  currencyLocked: boolean;
};

export type SettingsResult = { success: true } | { success: false; message: string; errors?: OrganizationErrors };

/** The fields whose values differ between two sets of settings, in form order. */
export function changedFields(before: OrganizationInput, after: OrganizationInput): (keyof OrganizationInput)[] {
  return (Object.keys(SETTINGS_FIELD_LABELS) as (keyof OrganizationInput)[]).filter((field) => before[field] !== after[field]);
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
