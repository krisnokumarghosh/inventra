"use server";

import { send } from "@/lib/core/send";
import { serverMutation } from "@/lib/core/server";
import type { CheckoutResult, ConfirmResult } from "@/lib/plan-price";

export async function startCheckout(plan: string): Promise<CheckoutResult> {
  return serverMutation<CheckoutResult>("/api/billing/checkout", { plan });
}

export async function confirmPayment(sessionId: string): Promise<ConfirmResult> {
  return send<ConfirmResult>("/api/billing/confirm", { sessionId });
}
