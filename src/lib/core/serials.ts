import type { Prisma } from "@/generated/prisma/client";
import type { SerialStatus } from "@/generated/prisma/enums";

/** Serial number ids from a request body, without trusting its shape. */
export const readSerialIds = (value: unknown) => [...new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, 5000) : [])];

type Move = {
  organizationId: string;
  productId: string;
  warehouseId: string;
  ids: string[];
  from: SerialStatus[];
  data: { status?: SerialStatus; warehouseId?: string };
};

/**
 * Changes the named serial numbers of one product in one warehouse and returns their numbers.
 * Null when one of them is not there in that state, and then nothing is changed.
 * Call it in the stock change's transaction, after the product is locked.
 */
export async function moveSerials(db: Prisma.TransactionClient, { organizationId, productId, warehouseId, ids, from, data }: Move) {
  if (ids.length === 0) return [];
  const where = { id: { in: ids }, organizationId, productId, warehouseId, status: { in: from } };
  const rows = await db.serialNumber.findMany({ where, orderBy: { serial: "asc" }, select: { serial: true } });
  if (rows.length !== ids.length) return null;
  await db.serialNumber.updateMany({ where, data });
  return rows.map(({ serial }) => serial);
}

/** Added to an audit summary. */
export const serialNote = (serials: string[]) => (serials.length > 0 ? `. Serial numbers: ${serials.join(", ")}` : "");
