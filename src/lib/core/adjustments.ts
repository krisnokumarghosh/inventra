import type { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { isKind, type AdjustmentInput, type AdjustmentList, type StockPlace } from "@/lib/adjustment";
import { pageOf } from "@/lib/list";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";

/** Column of the Stock table that holds each condition. */
export const CONDITION_COLUMN = { AVAILABLE: "available", DAMAGED: "damaged", QUARANTINED: "quarantined" } as const;

export async function readAdjustmentInput(request: Request): Promise<AdjustmentInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof AdjustmentInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  return {
    stockId: text("stockId"),
    kind: text("kind"),
    from: text("from"),
    to: text("to"),
    quantity: text("quantity"),
    reason: text("reason"),
    note: text("note"),
    expected: text("expected"),
  };
}

/** Past adjustments, newest first. */
export async function listAdjustments({ organizationId }: ApiMember, params: URLSearchParams): Promise<AdjustmentList> {
  const contains = { contains: params.get("q")?.trim().slice(0, 100), mode: "insensitive" } as const;
  const kind = params.get("kind") ?? "";
  const warehouseId = params.get("warehouse");
  const where: Prisma.StockAdjustmentWhereInput = {
    organizationId,
    ...(isKind(kind) && { kind }),
    ...(warehouseId && { warehouseId }),
    ...(contains.contains && { product: { OR: [{ name: contains }, { sku: contains }, { barcode: contains }] } }),
  };

  const total = await prisma.stockAdjustment.count({ where });
  const { page, pages, skip, take } = pageOf(params.get("page"), total);
  const direction = params.get("sort") === "date" && params.get("dir") !== "desc" ? "asc" : "desc";
  const rows = await prisma.stockAdjustment.findMany({
    where,
    orderBy: [{ createdAt: direction }, { id: direction }],
    skip,
    take,
    include: {
      product: { select: { id: true, name: true, sku: true, image: true, unit: true } },
      warehouse: { select: { name: true } },
      user: { select: { name: true } },
    },
  });

  return {
    adjustments: rows.map(({ id, kind, reason, note, fromCondition, toCondition, quantity, product, warehouse, batchNumber, user, createdAt }) => ({
      id,
      kind,
      reason,
      note,
      from: fromCondition,
      to: toCondition,
      quantity: quantity.toString(),
      product,
      warehouse: warehouse.name,
      batchNumber,
      user: user.name,
      createdAt: createdAt.toISOString(),
    })),
    total,
    page,
    pages,
  };
}

/** Everything that can be adjusted, for one product when its id is given. Places at 0 count too: something may turn up there. */
export async function listStockPlaces({ organizationId, timezone }: ApiMember, productId: string | null): Promise<StockPlace[]> {
  const today = new Date(todayIn(timezone));
  const rows = await prisma.stock.findMany({
    where: { organizationId, warehouse: { status: "ACTIVE" }, ...(productId && { productId }) },
    orderBy: [{ product: { name: "asc" } }, { warehouse: { name: "asc" } }, { expiryDate: "asc" }, { batchNumber: "asc" }],
    include: { product: { select: { id: true, name: true, sku: true, unit: true } }, warehouse: { select: { name: true } } },
  });

  return rows.map(({ id, product, warehouse, batchNumber, expiryDate, available, damaged, quarantined }) => ({
    id,
    product,
    warehouse: warehouse.name,
    batchNumber,
    expired: expiryDate !== null && expiryDate < today,
    amounts: { AVAILABLE: available.toString(), DAMAGED: damaged.toString(), QUARANTINED: quarantined.toString() },
  }));
}
