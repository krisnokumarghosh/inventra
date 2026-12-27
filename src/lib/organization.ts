import type { BusinessType, Plan } from "@/generated/prisma/enums";
import { emailError } from "./validation";

export const BUSINESS_TYPES: { value: BusinessType; label: string; hint: string }[] = [
  { value: "RETAILER", label: "Retailer", hint: "You sell to shoppers" },
  { value: "DISTRIBUTOR", label: "Distributor", hint: "You supply other businesses" },
  { value: "WHOLESALER", label: "Wholesaler", hint: "You sell in bulk" },
  { value: "OTHER", label: "Other", hint: "Something different" },
];

export const CURRENCIES = [
  { value: "BDT", label: "Bangladeshi taka", note: "BDT" },
  { value: "INR", label: "Indian rupee", note: "INR" },
  { value: "PKR", label: "Pakistani rupee", note: "PKR" },
  { value: "USD", label: "US dollar", note: "USD" },
  { value: "EUR", label: "Euro", note: "EUR" },
  { value: "GBP", label: "British pound", note: "GBP" },
  { value: "AED", label: "UAE dirham", note: "AED" },
  { value: "SAR", label: "Saudi riyal", note: "SAR" },
  { value: "SGD", label: "Singapore dollar", note: "SGD" },
  { value: "MYR", label: "Malaysian ringgit", note: "MYR" },
];

/** Same values as the colour tokens in globals.css. Stored as hex, because a custom colour has no token. */
export const PLAN_LABELS: Record<Plan, string> = { STARTER: "Starter", GROWTH: "Growth", SCALE: "Scale" };

export const BRAND_COLORS = [
  { value: "#005a46", label: "Green" },
  { value: "#97c21e", label: "Lime" },
  { value: "#ffc800", label: "Yellow" },
  { value: "#c8924a", label: "Caramel" },
  { value: "#c4291c", label: "Red" },
  { value: "#1d4e89", label: "Blue" },
];

export type OrganizationInput = {
  name: string;
  businessType: string;
  email: string;
  currency: string;
  timezone: string;
  brandColor: string;
};

export type OrganizationErrors = Partial<Record<keyof OrganizationInput, string>>;

/** What the API answers, for both success and failure. */
export type CreateOrganizationResult =
  | { success: true }
  | { success: false; message: string; errors?: OrganizationErrors };

function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return Boolean(value);
  } catch {
    return false;
  }
}

/** Rules shared by the form and the API. Only fields with a problem are returned. */
export function organizationErrors(input: OrganizationInput): OrganizationErrors {
  const errors: OrganizationErrors = {};
  const name = input.name.trim();
  const email = emailError(input.email);

  if (!name) errors.name = "Enter your organization’s name.";
  else if (name.length > 100) errors.name = "Name must be 100 characters or fewer.";
  if (!BUSINESS_TYPES.some((type) => type.value === input.businessType)) errors.businessType = "Choose your business type.";
  if (email) errors.email = email;
  else if (input.email.trim().length > 254) errors.email = "Email must be 254 characters or fewer.";
  if (!CURRENCIES.some((currency) => currency.value === input.currency)) errors.currency = "Choose a currency.";
  if (!isTimezone(input.timezone)) errors.timezone = "Choose a time zone.";
  if (!/^#[0-9a-f]{6}$/i.test(input.brandColor)) errors.brandColor = "Choose a brand color.";

  return errors;
}

/** Ink or white, whichever is easier to read on the given colour (WCAG contrast). */
export function textOnColor(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const inkLuminance = 0.0116;
<<<<<<< HEAD
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / (inkLuminance + 0.05) ? "text-white" : "text-on-accent";
=======
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / (inkLuminance + 0.05) ? "text-white" : "text-night";
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
}
