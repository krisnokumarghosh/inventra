"use server";

import type { AdjustResult, AdjustmentInput } from "@/lib/adjustment";
import { send } from "@/lib/core/send";

export async function adjustStock(input: AdjustmentInput): Promise<AdjustResult> {
  return send<AdjustResult>("/api/adjustments", input);
}
