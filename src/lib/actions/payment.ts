"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { PaymentInput, PaymentOptions, PaymentResult, SavePaymentResult } from "@/lib/payment";

/** Loaded when the form opens, so the balances are current. */
export async function loadPaymentOptions(): Promise<PaymentOptions> {
  return serverFetch<PaymentOptions>("/api/payments/options");
}

/** Records a payment that was already made outside the app. */
export async function recordPayment(input: PaymentInput): Promise<SavePaymentResult> {
  return send<SavePaymentResult>("/api/payments", input);
}

export async function voidPayment(id: string): Promise<PaymentResult> {
  return send<PaymentResult>(`/api/payments/${encodeURIComponent(id)}/void`, {});
}
