"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { SalesAction, SalesOptions, SalesOrderInput, SaveSalesOrderResult } from "@/lib/sales-order";

const pathOf = (id: string) => `/api/sales-orders/${encodeURIComponent(id)}`;

export async function loadSalesOptions() {
  return serverFetch<SalesOptions>("/api/sales-orders/options");
}

/** Creates a draft, or edits one when an id is given. */
export async function saveSalesOrder(input: SalesOrderInput, id?: string): Promise<SaveSalesOrderResult> {
  return id ? send<SaveSalesOrderResult>(pathOf(id), input, "PUT") : send<SaveSalesOrderResult>("/api/sales-orders", input);
}

export async function changeSalesOrder(id: string, action: SalesAction): Promise<SaveSalesOrderResult> {
  return send<SaveSalesOrderResult>(pathOf(id), { action }, "PATCH");
}
