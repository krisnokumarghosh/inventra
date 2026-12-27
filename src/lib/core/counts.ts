import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { countCode, isCountStatus, type CountDetails, type CountList } from "@/lib/count";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";

export async function listCounts({ organizationId }: ApiMember, params: URLSearchParams): Promise<CountList> {
  const q = params.get("q")?.trim().slice(0, 100) ?? "";
  // "CC-0007" and "7" both find count number 7.
  const number = Number(/^(?:cc-?)?(\d{1,9})$/i.exec(q)?.[1]);
  const status = params.get("status") ?? "";
  const warehouseId = params.get("warehouse");
  const where: Prisma.CycleCountWhereInput = {
    organizationId,
    ...(isCountStatus(status) && { status }),
    ...(warehouseId && { warehouseId }),
    ...(q && (number ? { number } : { warehouse: { name: { contains: q, mode: "insensitive" } } })),
  };

  const total = await prisma.cycleCount.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const direction = params.get("sort") === "date" && params.get("dir") !== "desc" ? "asc" : "desc";
  const rows = await prisma.cycleCount.findMany({
    where,
    orderBy: [{ number: direction }],
    skip,
    take,
    include: { warehouse: { select: { name: true } }, createdBy: { select: { name: true } }, _count: { select: { lines: true } } },
  });

  return {
    counts: rows.map(({ id, number, status, warehouse, createdBy, createdAt, _count }) => ({
      id,
      number,
      status,
      warehouse: warehouse.name,
      createdBy: createdBy.name,
      createdAt: createdAt.toISOString(),
      lines: _count.lines,
    })),
    total,
    page,
    pages,
  };
}

export async function getCount({ organizationId }: ApiMember, id: string): Promise<CountDetails | null> {
  const count = await prisma.cycleCount.findFirst({
    where: { id, organizationId },
    include: {
      warehouse: { select: { name: true } },
      createdBy: { select: { name: true } },
      lines: {
        orderBy: [{ stock: { product: { name: "asc" } } }, { stock: { batchNumber: "asc" } }, { id: "asc" }],
        include: { stock: { include: { product: { select: { name: true, sku: true, unit: true } }, bin: { select: { code: true } } } } },
      },
    },
  });
  if (!count) return null;

  return {
    id: count.id,
    number: count.number,
    status: count.status,
    warehouse: count.warehouse.name,
    createdBy: count.createdBy.name,
    createdAt: count.createdAt.toISOString(),
    closedAt: count.closedAt?.toISOString() ?? null,
    lines: count.lines.map(({ id, expected, counted, stock }) => ({
      id,
      product: stock.product,
      batchNumber: stock.batchNumber,
      bin: stock.bin?.code ?? null,
      expected: expected.toString(),
      counted: counted?.toString() ?? null,
      reserved: stock.reserved.toString(),
    })),
  };
}

/** Thrown to undo the whole approval. */
export class CountProblem extends Error {}

/**
 * Applies what was counted: each line's difference from the start of the count (counted − expected) is added to today's
 * available stock, so deliveries and sales recorded in the meantime are kept. Lines left empty change nothing. When a
 * difference would take stock below zero, nothing at all is applied. Values use the product's cost price, like other
 * adjustments. Returns how many lines changed.
 */
export async function applyCount(db: Prisma.TransactionClient, organizationId: string, count: { id: string; number: number; warehouseId: string; createdById: string }) {
  const { warehouseId } = count;
  const [warehouse] = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
  if (!warehouse) throw new CountProblem("This warehouse is archived. Cancel the count.");

  const lines = await db.cycleCountLine.findMany({
    where: { countId: count.id, counted: { not: null }, stock: { organizationId, warehouseId } },
    include: { stock: true },
    orderBy: [{ stock: { productId: "asc" } }, { stockId: "asc" }],
  });
  const changed = lines.map((line) => ({ ...line, difference: line.counted!.minus(line.expected) })).filter((line) => !line.difference.isZero());
  if (changed.length === 0) return 0;

  // Locked in one order, so two changes cannot wait for each other forever.
  const products = await db.$queryRaw<{ id: string; name: string; costPrice: string }[]>`
    SELECT id, name, "costPrice"::text FROM product
    WHERE "organizationId" = ${organizationId} AND id IN (${Prisma.join([...new Set(changed.map(({ stock }) => stock.productId))])})
    ORDER BY id FOR NO KEY UPDATE`;

  for (const { stockId, stock, difference } of changed) {
    const product = products.find(({ id }) => id === stock.productId)!;
    const { productId, batchNumber, expiryDate } = stock;
    // The condition is part of the update, so stock can never end up below zero.
    const { count: updated } = await db.stock.updateMany({
      where: { id: stockId, organizationId, available: { gte: difference.negated() } },
      data: { available: { increment: difference } },
    });
    if (!updated) throw new CountProblem(`${product.name}${batchNumber && `, batch ${batchNumber}`} has less in stock now than the difference to take away. Cancel and count again.`);

    const place = { organizationId, warehouseId, productId, batchNumber, userId: count.createdById };
    const { id: adjustmentId } = await db.stockAdjustment.create({
      data: { ...place, kind: "COUNT", reason: "COUNT_DIFFERENCE", note: `Cycle count ${countCode(count.number)}`, fromCondition: "AVAILABLE", quantity: difference },
      select: { id: true },
    });
    const { _sum } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true } });
    await db.stockMovement.create({
      data: { ...place, adjustmentId, type: "ADJUSTMENT", condition: "AVAILABLE", expiryDate, quantity: difference, balance: _sum.available ?? 0, unitCost: product.costPrice },
    });
  }
  return changed.length;
}
