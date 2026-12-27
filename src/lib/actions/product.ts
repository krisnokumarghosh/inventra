"use server";

import type { ProductStatus } from "@/generated/prisma/enums";
import { send } from "@/lib/core/send";
import type { ProductInput, SaveProductResult, SaveResult } from "@/lib/product";
import type { ImportResult } from "@/lib/product-csv";

/** Adds a product, or edits it when an id is given. */
export async function saveProduct(input: ProductInput, id?: string): Promise<SaveProductResult> {
  return id ? send<SaveProductResult>(`/api/products/${encodeURIComponent(id)}`, input, "PUT") : send<SaveProductResult>("/api/products", input);
}

export async function setProductStatus(id: string, status: ProductStatus): Promise<SaveResult> {
  return send(`/api/products/${encodeURIComponent(id)}`, { status }, "PATCH");
}

export async function addPack(productId: string, name: string, factor: string): Promise<SaveResult> {
  return send(`/api/products/${encodeURIComponent(productId)}/units`, { name, factor });
}

export async function removePack(productId: string, packId: string): Promise<SaveResult> {
  return send(`/api/products/${encodeURIComponent(productId)}/units/${encodeURIComponent(packId)}`, undefined, "DELETE");
}

/** With `commit` false nothing is saved: the file is only checked. */
export async function importProducts(csv: string, commit: boolean): Promise<ImportResult> {
  return send<ImportResult>("/api/products/import", { csv, commit });
}

export async function addCategory(name: string, parentId: string): Promise<SaveResult> {
  return send("/api/categories", { name, parentId });
}

export async function renameCategory(id: string, name: string): Promise<SaveResult> {
  return send(`/api/categories/${encodeURIComponent(id)}`, { name }, "PATCH");
}
