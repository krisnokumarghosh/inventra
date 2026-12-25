"use server";

import type { WarehouseStatus } from "@/generated/prisma/enums";
import { send } from "@/lib/core/send";
import type { SaveWarehouseResult, WarehouseInput } from "@/lib/warehouse";

/** Adds a warehouse, or edits it when an id is given. */
export async function saveWarehouse(input: WarehouseInput, id?: string): Promise<SaveWarehouseResult> {
  return id ? send<SaveWarehouseResult>(`/api/warehouses/${encodeURIComponent(id)}`, input, "PUT") : send<SaveWarehouseResult>("/api/warehouses", input);
}

export async function setWarehouseStatus(id: string, status: WarehouseStatus): Promise<SaveWarehouseResult> {
  return send(`/api/warehouses/${encodeURIComponent(id)}`, { status }, "PATCH");
}
