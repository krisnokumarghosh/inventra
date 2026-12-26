"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { Decision, DecideResult, RequestInput, RequestOptions, SaveRequestResult } from "@/lib/purchase-request";

const pathOf = (id: string) => `/api/purchase-requests/${encodeURIComponent(id)}`;

/** Loaded when the form opens, so lists do not carry every product. */
export async function loadRequestOptions(): Promise<RequestOptions> {
  return serverFetch<RequestOptions>("/api/purchase-requests/options");
}

export async function saveRequest(input: RequestInput): Promise<SaveRequestResult> {
  return send<SaveRequestResult>("/api/purchase-requests", input);
}

/** Approve or reject take an optional reason. Cancel does not. */
export async function decideRequest(id: string, action: Decision, reason?: string): Promise<DecideResult> {
  return send<DecideResult>(pathOf(id), { action, reason: reason || undefined }, "PATCH");
}
