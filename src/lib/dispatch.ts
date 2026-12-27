import type { DispatchStatus, MemberRole, ProductUnit } from "@/generated/prisma/enums";
import { quantityError } from "@/lib/stock";

export const DISPATCH_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "WAREHOUSE_MANAGER", "SALES_MANAGER"];
export const canDispatch = (role: MemberRole) => DISPATCH_EDITORS.includes(role);

export const DISPATCH_STATUS: Record<DispatchStatus, { label: string; className: string }> = {
  PACKED: { label: "Packed", className: "bg-mist text-ink" },
  SENT: { label: "Sent", className: "bg-green-100 text-green" },
  CANCELLED: { label: "Unpacked", className: "bg-danger-100 text-danger" },
};

export type DispatchAction = "send" | "cancel";

/** 3 is shown as "DN-0003". */
export const dispatchCode = (number: number) => `DN-${String(number).padStart(4, "0")}`;

/** Held stock that is not in a parcel yet, one batch of one product. */
export type ToPack = { itemId: string; stockId: string; product: string; sku: string; unit: ProductUnit; batchNumber: string; expiryDate: string | null; expired: boolean; quantity: string };

export type ReadyOrder = { id: string; number: number; customer: string; warehouse: string; dueDate: string | null; lines: ToPack[] };

export type DispatchList = {
  ready: ReadyOrder[];
  dispatches: { id: string; number: number; orderNumber: number; customer: string; warehouse: string; status: DispatchStatus; createdAt: string; sentAt: string | null }[];
  total: number;
  page: number;
  pages: number;
};

export type DispatchDetails = {
  dispatch: {
    id: string;
    number: number;
    orderNumber: number;
    customerName: string;
    customerPhone: string | null;
    orderNote: string | null;
    warehouse: string;
    status: DispatchStatus;
    note: string | null;
    packedBy: string;
    createdAt: string;
    sentBy: string | null;
    sentAt: string | null;
  };
  items: { id: string; product: string; sku: string; unit: ProductUnit; batchNumber: string; expiryDate: string | null; expired: boolean; quantity: string }[];
  /** What to choose before sending. Empty unless the parcel is packed and holds products with serial numbers on record. */
  serials: SerialChoice[];
};

/** `needed` is the quantity in the parcel, or fewer when the warehouse has fewer numbers on record (stock added without them). */
export type SerialChoice = { productId: string; product: string; quantity: number; needed: number; options: { id: string; serial: string }[] };

export type PackLine = { itemId: string; stockId: string; quantity: string };
export type PackInput = { orderId: string; note: string; lines: PackLine[] };
export type SaveDispatchResult = { success: true; id: string } | { success: false; message: string; errors?: Record<string, string> };

export const lineKey = ({ itemId, stockId }: { itemId: string; stockId: string }) => `${itemId}:${stockId}`;

/** Rules shared by the form and the API. An empty quantity leaves that line out of the parcel. */
export function packErrors(lines: PackLine[], open: ToPack[]) {
  const errors: Record<string, string> = {};
  for (const line of lines) {
    const found = open.find((option) => lineKey(option) === lineKey(line));
    if (!line.quantity) continue;
    const problem = !found
      ? "This is no longer held. Refresh the page."
      : found.expired
        ? "This batch has expired and cannot be sent."
        : (quantityError(line.quantity, found.unit) ?? (Number(line.quantity) > Number(found.quantity) ? "That is more than is held." : undefined));
    if (problem) errors[lineKey(line)] = problem;
  }
  return errors;
}

export const DISPATCH_FILTER = ["q", "status", "sort", "dir", "page"] as const;
