"use server";

import { send } from "@/lib/core/send";
import type { DispatchAction, PackInput, SaveDispatchResult } from "@/lib/dispatch";

export async function packOrder(input: PackInput): Promise<SaveDispatchResult> {
  return send<SaveDispatchResult>("/api/dispatches", input);
}

export async function changeDispatch(id: string, action: DispatchAction): Promise<SaveDispatchResult> {
  return send<SaveDispatchResult>(`/api/dispatches/${encodeURIComponent(id)}`, { action }, "PATCH");
}
