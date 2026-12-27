"use server";

import { send } from "@/lib/core/send";
import type { ReturnDecision, ReturnInput, SaveReturnResult } from "@/lib/return";

export async function createReturn(input: ReturnInput): Promise<SaveReturnResult> {
  return send<SaveReturnResult>("/api/returns", input);
}

export async function decideReturn(id: string, decision: ReturnDecision): Promise<SaveReturnResult> {
  return send<SaveReturnResult>(`/api/returns/${encodeURIComponent(id)}`, decision, "PATCH");
}
