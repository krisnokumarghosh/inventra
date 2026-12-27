"use server";

import { send } from "@/lib/core/send";
import type { CountAction, CountEntry, CountResult } from "@/lib/count";

export async function startCount(warehouseId: string): Promise<CountResult> {
  return send<CountResult>("/api/counts", { warehouseId });
}

export async function changeCount(id: string, action: CountAction, lines: CountEntry[] = []): Promise<CountResult> {
  return send<CountResult>(`/api/counts/${encodeURIComponent(id)}`, { action, lines }, "PATCH");
}
