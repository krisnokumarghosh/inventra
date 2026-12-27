import type { SerialStatus } from "@/generated/prisma/enums";

export const SERIAL_STATUS: Record<SerialStatus, { label: string; className: string }> = {
  IN_STOCK: { label: "In stock", className: "bg-green-100 text-green" },
  SOLD: { label: "Sold", className: "bg-mist text-ink" },
  RETURNED: { label: "Returned", className: "bg-yellow-100 text-ink" },
  REMOVED: { label: "Removed", className: "bg-danger-100 text-danger" },
};

export const SERIAL_PATTERN = /^[A-Z0-9][A-Z0-9._/-]{0,59}$/;

/** One per line, or separated by commas or spaces. Stored in capitals, so "sn1" and "SN1" are the same number. */
export const parseSerials = (text: string) => text.toUpperCase().split(/[\s,;]+/).filter(Boolean);

export type SerialOption = { id: string; serial: string };

export type SerialList = {
  serials: { id: string; serial: string; status: SerialStatus; warehouse: string; updatedAt: string }[];
  total: number;
  page: number;
  pages: number;
};

export const SERIAL_FILTER = ["q", "status", "page"] as const;
