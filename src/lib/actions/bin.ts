"use server";

import type { BinResult } from "@/lib/bin";
import { send } from "@/lib/core/send";

export async function addBin(warehouseId: string, code: string): Promise<BinResult> {
  return send<BinResult>("/api/bins", { warehouseId, code });
}

export async function removeBin(id: string): Promise<BinResult> {
  return send<BinResult>(`/api/bins/${encodeURIComponent(id)}`, undefined, "DELETE");
}

/** An empty `binId` takes the line out of its bin. */
export async function assignBin(stockId: string, binId: string): Promise<BinResult> {
  return send<BinResult>("/api/bins", { stockId, binId }, "PATCH");
}
