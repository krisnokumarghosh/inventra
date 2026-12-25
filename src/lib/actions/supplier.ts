"use server";

import type { SupplierStatus } from "@/generated/prisma/enums";
import { send } from "@/lib/core/send";
import type { SavePriceResult, SaveSupplierResult, SupplierInput } from "@/lib/supplier";

const pathOf = (id: string) => `/api/suppliers/${encodeURIComponent(id)}`;

/** Adds a supplier, or edits it when an id is given. */
export async function saveSupplier(input: SupplierInput, id?: string): Promise<SaveSupplierResult> {
  return id ? send<SaveSupplierResult>(pathOf(id), input, "PUT") : send<SaveSupplierResult>("/api/suppliers", input);
}

export async function setSupplierStatus(id: string, status: SupplierStatus): Promise<SaveSupplierResult> {
  return send<SaveSupplierResult>(pathOf(id), { status }, "PATCH");
}

/** Adds a product to a supplier, or changes its price. */
export async function saveSupplierPrice(id: string, productId: string, price: string): Promise<SavePriceResult> {
  return send<SavePriceResult>(`${pathOf(id)}/products/${encodeURIComponent(productId)}`, { price }, "PUT");
}

export async function removeSupplierProduct(id: string, productId: string): Promise<SavePriceResult> {
  return send<SavePriceResult>(`${pathOf(id)}/products/${encodeURIComponent(productId)}`, {}, "DELETE");
}
