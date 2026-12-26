"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { QuotationInput, QuotationOptions, QuotationStatusResult, SaveQuotationResult } from "@/lib/quotation";

/** Loaded when the form opens, so prices and suppliers are current. */
export async function loadQuotationOptions(): Promise<QuotationOptions> {
  return serverFetch<QuotationOptions>("/api/quotations/options");
}

/** Records a new quotation. It starts open. */
export async function saveQuotation(input: QuotationInput): Promise<SaveQuotationResult> {
  return send<SaveQuotationResult>("/api/quotations", input);
}

/** Accepts or rejects an open quotation. The server checks that it is still open and, for an acceptance, not expired. */
export async function setQuotationStatus(id: string, status: "ACCEPTED" | "REJECTED"): Promise<QuotationStatusResult> {
  return send<QuotationStatusResult>(`/api/quotations/${encodeURIComponent(id)}`, { status }, "PATCH");
}
