import type { ProductUnit } from "@/generated/prisma/enums";

export type Bin = { id: string; code: string; lines: number };

export type BinLine = { id: string; product: { id: string; name: string; sku: string; unit: ProductUnit }; batchNumber: string; binId: string | null; available: string; reserved: string; damaged: string; quarantined: string };

/** One warehouse's bins, and a page of its stock lines with where each one is kept. */
export type WarehouseBins = {
  warehouse: { id: string; name: string; archived: boolean };
  bins: Bin[];
  lines: BinLine[];
  total: number;
  page: number;
  pages: number;
};

export type BinResult = { success: true } | { success: false; message: string };

/** Codes such as "A-01-3". They are kept in capitals, so "a1" and "A1" are one bin. */
export const binCodeError = (code: string) => (/^[A-Z0-9][A-Z0-9._/-]{0,19}$/i.test(code.trim()) ? undefined : "Use up to 20 letters, numbers and dashes, with no spaces.");

export const BIN_FILTER = ["q", "bin", "sort", "dir", "page"] as const;
