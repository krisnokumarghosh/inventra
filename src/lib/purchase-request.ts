import type { MemberRole, ProductUnit, PurchaseRequestStatus } from "@/generated/prisma/enums";
import { quantityError } from "@/lib/stock";

/** Who may ask for things to be bought. */
export const REQUEST_CREATORS: MemberRole[] = ["OWNER", "ADMIN", "PROCUREMENT_OFFICER"];
export const canCreateRequests = (role: MemberRole) => REQUEST_CREATORS.includes(role);

/** Approving and rejecting is for the owner and admins only. An admin may not decide their own request. */
export const canDecideRequest = (role: MemberRole, requestedById: string, userId: string) => role === "OWNER" || (role === "ADMIN" && requestedById !== userId);

/** The requester, or an owner or admin, may cancel while it is still pending. */
export const canCancelRequest = (role: MemberRole, requestedById: string, userId: string) => role === "OWNER" || role === "ADMIN" || (requestedById === userId && canCreateRequests(role));

export const MAX_REQUEST_LINES = 100;
export const MAX_REQUEST_NOTE = 500;

export const REQUEST_STATUS: Record<PurchaseRequestStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-yellow-100 text-ink" },
  APPROVED: { label: "Approved", className: "bg-green-100 text-green" },
  REJECTED: { label: "Rejected", className: "bg-danger-100 text-danger" },
  CANCELLED: { label: "Cancelled", className: "bg-mist text-ink" },
};

/** Only pending requests can change. */
export const DECISIONS = ["approve", "reject", "cancel"] as const;
export type Decision = (typeof DECISIONS)[number];

/** 12 is shown as "PR-0012". */
export const requestCode = (number: number) => `PR-${String(number).padStart(4, "0")}`;

export type RequestLineInput = { productId: string; quantity: string };
export type RequestInput = { note: string; lines: RequestLineInput[] };
export type RequestErrors = { note?: string; lines?: string; line?: Record<string, { productId?: string; quantity?: string }> };
export type SaveRequestResult = { success: true; id: string } | { success: false; message: string; errors?: RequestErrors };
export type DecideResult = { success: true; id: string } | { success: false; message: string };

/** Rules shared by the form and the API. `units` has every active product of the organization. */
export function requestErrors(input: RequestInput, units: Map<string, ProductUnit>): RequestErrors {
  const errors: RequestErrors = {};
  if (input.note.trim().length > MAX_REQUEST_NOTE) errors.note = `Use ${MAX_REQUEST_NOTE} characters or fewer.`;

  if (input.lines.length === 0) errors.lines = "Add at least one product.";
  else if (input.lines.length > MAX_REQUEST_LINES) errors.lines = `A request can have up to ${MAX_REQUEST_LINES} products.`;
  else if (new Set(input.lines.map(({ productId }) => productId)).size !== input.lines.length) errors.lines = "Each product can be on the request only once.";

  for (const { productId, quantity } of input.lines) {
    const unit = units.get(productId);
    const line: { productId?: string; quantity?: string } = {};
    if (!unit) line.productId = "This product is not available any more. Remove it.";
    const problem = quantityError(quantity, unit);
    if (problem) line.quantity = problem;
    if (Object.keys(line).length > 0) errors.line = { ...errors.line, [productId]: line };
  }

  return errors;
}

export type RequestList = {
  requests: { id: string; number: number; status: PurchaseRequestStatus; requester: string; lines: number; createdAt: string; decidedAt: string | null }[];
  total: number;
  page: number;
  pages: number;
};

export type RequestDetails = {
  request: {
    id: string;
    number: number;
    status: PurchaseRequestStatus;
    note: string | null;
    requester: string;
    requestedById: string;
    createdAt: string;
    decidedBy: string | null;
    decidedAt: string | null;
    decisionNote: string | null;
  };
  items: { productId: string; name: string; sku: string; image: string | null; unit: ProductUnit; quantity: string }[];
  /** What the signed-in member may do here. The server checks again on every change. */
  can: { approve: boolean; reject: boolean; cancel: boolean };
  history: { id: string; summary: string; createdAt: string; user: string }[];
};

/** Active products, for the request form. */
export type RequestOptions = { products: { id: string; name: string; sku: string; unit: ProductUnit }[] };

export const REQUEST_FILTER = ["q", "status", "sort", "dir", "page"] as const;

/** "Created purchase request PR-0001 with 3 products". */
export const requestSummary = (verb: string, number: number, lines: number) =>
  `${verb} purchase request ${requestCode(number)} with ${lines} ${lines === 1 ? "product" : "products"}`;
