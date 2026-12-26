"use server";

import { send } from "@/lib/core/send";
import type { ReceiveInput, ReceiveResult } from "@/lib/receiving";

export async function receiveDelivery(orderId: string, input: ReceiveInput): Promise<ReceiveResult> {
  return send<ReceiveResult>(`/api/receiving/${encodeURIComponent(orderId)}`, input);
}
