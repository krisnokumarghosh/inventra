"use server";

import { send } from "@/lib/core/send";
import type { AddStockResult, OpeningInput } from "@/lib/stock";

export async function addOpeningStock(input: OpeningInput): Promise<AddStockResult> {
  return send<AddStockResult>("/api/stock", input);
}
