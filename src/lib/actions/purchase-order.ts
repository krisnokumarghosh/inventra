"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { PurchaseOrderInput, PurchaseOrderOptions, SavePurchaseOrderResult } from "@/lib/purchase-order";

const pathOf = (id: string) => `/api/purchase-orders/${encodeURIComponent(id)}`;

/** Loaded when the form opens, so lists do not carry every price. */
export async function loadOrderOptions(): Promise<PurchaseOrderOptions> {
  return serverFetch<PurchaseOrderOptions>("/api/purchase-orders/options");
}

/** Creates a draft, or edits one when an id is given. */
export async function savePurchaseOrder(input: PurchaseOrderInput, id?: string): Promise<SavePurchaseOrderResult> {
  return id ? send<SavePurchaseOrderResult>(pathOf(id), input, "PUT") : send<SavePurchaseOrderResult>("/api/purchase-orders", input);
}

export async function setPurchaseOrderStatus(id: string, status: "ORDERED" | "CANCELLED" | "RECEIVED"): Promise<SavePurchaseOrderResult> {
  return send<SavePurchaseOrderResult>(pathOf(id), { status }, "PATCH");
}
