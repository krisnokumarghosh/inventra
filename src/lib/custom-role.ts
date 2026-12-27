/**
 * What a custom role takes away from its base role. Pure rules, used by the proxy, the server checks and the form.
 * A custom role only ever removes: the base role's own checks still apply on top.
 */

/** Set by src/proxy.ts on every API and dashboard request. */
export const PATH_HEADER = "x-inventra-path";
export const METHOD_HEADER = "x-inventra-method";

/** Stock is on every dashboard's home page, so it cannot be hidden. */
export const ALWAYS_SHOWN = ["stock"];

export type Limits = { hiddenSections: string[]; readOnly: boolean };

/**
 * The menu section behind each /api folder. Null belongs to no section.
 * A new folder must be added here: until then custom roles are refused, so nothing is left open by mistake.
 */
const API_SECTIONS: Record<string, string | null> = {
  adjustments: "adjustments",
  audit: "audit",
  billing: "billing",
  bins: "warehouses",
  categories: "products",
  counts: "counts",
  dispatches: "dispatch",
  insights: "insights",
  invitations: "members",
  "join-requests": "members",
  members: "members",
  overview: null,
  payments: "payments",
  products: "products",
  profit: "profit",
  "purchase-orders": "purchase-orders",
  "purchase-requests": "requisitions",
  quotations: "quotations",
  receiving: "receiving",
  reorder: "reorder",
  reports: "reports",
  reservations: "reservations",
  returns: "returns",
  "sales-orders": "sales-orders",
  settings: "settings",
  stock: "stock",
  suppliers: "suppliers",
  transfers: "transfers",
  valuation: "valuation",
  warehouses: "warehouses",
};

/** Lists that pages of other sections read: category names, the stock page's adjust form, and display settings. Reading only. */
const SHARED_READS = ["/api/categories", "/api/adjustments/options", "/api/settings/display"];

/** Why an API call is refused, or null when the custom role allows it. Without a path or method, it is refused. */
export function customRoleBlock({ hiddenSections, readOnly }: Limits, path: string | null, method: string | null): "hidden" | "readonly" | null {
  const [, api, folder = ""] = path?.split("/") ?? [];
  if (!path || !method || api !== "api" || !Object.hasOwn(API_SECTIONS, folder)) return "hidden";

  const reading = method === "GET" || method === "HEAD";
  if (!reading && readOnly) return "readonly";
  if (reading && SHARED_READS.includes(path)) return null;

  const section = API_SECTIONS[folder];
  return section && hiddenSections.includes(section) ? "hidden" : null;
}

/** For dashboard pages: "/dashboard/owner/products/abc" belongs to "products". */
export function hidesPage({ hiddenSections }: Limits, path: string | null) {
  if (!path) return true;
  return hiddenSections.includes(path.split("/")[3] ?? "");
}
