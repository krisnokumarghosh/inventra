"use server";

import type { ProductStatus } from "@/generated/prisma/enums";
import { send } from "@/lib/core/send";
import type { ProductInput, SaveProductResult, SaveResult } from "@/lib/product";

/** Adds a product, or edits it when an id is given. */
export async function saveProduct(input: ProductInput, id?: string): Promise<SaveProductResult> {
  return id ? send<SaveProductResult>(`/api/products/${encodeURIComponent(id)}`, input, "PUT") : send<SaveProductResult>("/api/products", input);
}

export async function setProductStatus(id: string, status: ProductStatus): Promise<SaveResult> {
  return send(`/api/products/${encodeURIComponent(id)}`, { status }, "PATCH");
}

export async function addCategory(name: string, parentId: string): Promise<SaveResult> {
  return send("/api/categories", { name, parentId });
}

export async function renameCategory(id: string, name: string): Promise<SaveResult> {
  return send(`/api/categories/${encodeURIComponent(id)}`, { name }, "PATCH");
}
