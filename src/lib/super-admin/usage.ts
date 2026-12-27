import type { OrganizationStatus, Plan } from "@/generated/prisma/enums";

export const USAGE_FILTER = ["q", "sort", "dir", "page"] as const;

/** What is counted for each organization, in the order shown. */
export const USAGE_COLUMNS = [
  { key: "members", label: "Members" },
  { key: "products", label: "Products" },
  { key: "warehouses", label: "Warehouses" },
  { key: "salesOrders", label: "Sales orders" },
  { key: "purchaseOrders", label: "Purchase orders" },
] as const;

export type UsageKey = (typeof USAGE_COLUMNS)[number]["key"];
export type UsageCounts = Record<UsageKey, number>;

/** Counts only. No record inside an organization is ever sent. */
export type UsageRow = { id: string; name: string; plan: Plan; status: OrganizationStatus; counts: UsageCounts };
export type UsageList = { organizations: UsageRow[]; totals: UsageCounts; total: number; page: number; pages: number };
