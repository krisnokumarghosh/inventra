import { Prisma } from "@/generated/prisma/client";
import type { AdjustmentKind, AdjustmentReason, ProductUnit, StockCondition } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { KINDS, adjustmentErrors, conditionLabel, isKind, type AdjustmentInput, type AdjustmentList, type PendingAdjustments, type StockPlace } from "@/lib/adjustment";
import { moveSerials, readSerialIds, serialNote } from "@/lib/core/serials";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { unitOf } from "@/lib/product";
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
    // Left out when there are none, so a request still equals one saved without the field.
    ...(text("kind") === "REMOVAL" && readSerialIds(body?.serialIds).length > 0 && { serialIds: readSerialIds(body?.serialIds) }),
  };
}

/**
 * Locks the warehouse and product and checks the correction against the stock as it is now.
 * "changed" means the stock is no longer what the person saw. `checkExpected` is left off when approving a change of an
 * amount, which stays right however much else has happened.
 */
export async function checkAdjustment(db: Prisma.TransactionClient, organizationId: string, input: AdjustmentInput, checkExpected = true) {
  const found = await db.stock.findFirst({ where: { id: input.stockId, organizationId }, select: { warehouseId: true, productId: true } });
  if (!found) return { errors: adjustmentErrors(input) };
  const { warehouseId, productId } = found;

  // Locked in the same order as when stock is added. Changes to one product's stock wait for each other.
  const [warehouse] = await db.$queryRaw<{ name: string }[]>`
    SELECT name FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
  if (!warehouse) return { errors: { stockId: "This warehouse is archived." } };
  const [product] = await db.$queryRaw<{ name: string; unit: ProductUnit; costPrice: string }[]>`
    SELECT name, unit::text, "costPrice"::text FROM product WHERE id = ${productId} AND "organizationId" = ${organizationId} FOR NO KEY UPDATE`;

  const stock = await db.stock.findUniqueOrThrow({ where: { id: input.stockId, organizationId } });
  const amounts = { AVAILABLE: stock.available.toString(), DAMAGED: stock.damaged.toString(), QUARANTINED: stock.quarantined.toString() };
  const from = input.from as StockCondition;
  // Checked before the other rules. It also stops a double click from removing stock twice.
  if (checkExpected && Object.hasOwn(amounts, from) && input.expected !== amounts[from]) return "changed" as const;

  const errors = adjustmentErrors(input, { unit: product.unit, amounts });
  if (Object.keys(errors).length > 0) return { errors };

  const kind = input.kind as AdjustmentKind;
  const to = kind === "CONDITION" ? (input.to as StockCondition) : null;
  const amount = new Prisma.Decimal(input.quantity);
  const quantity = kind === "COUNT" ? amount.minus(amounts[from]) : kind === "REMOVAL" ? amount.negated() : amount;
  const changes = to ? [{ condition: from, quantity: amount.negated() }, { condition: to, quantity: amount }] : [{ condition: from, quantity }];
  const what = to ? `${conditionLabel(from)} to ${conditionLabel(to)}` : conditionLabel(from);
  const { batchNumber } = stock;
  // Requests saved before serial numbers were asked for have none.
  const serialIds = kind === "REMOVAL" ? (input.serialIds ?? []) : [];
  const serials = await db.serialNumber.findMany({
    where: { id: { in: serialIds }, organizationId, productId, warehouseId, status: { in: ["IN_STOCK", "RETURNED"] } },
    orderBy: { serial: "asc" },
    select: { serial: true },
  });
  if (serials.length !== serialIds.length) return { errors: { serialIds: "A chosen serial number is no longer in stock here." } };
  const named = serialNote(serials.map(({ serial }) => serial));
  const detail = `${quantity} ${unitOf(product.unit).note} of ${product.name} in ${warehouse.name}${batchNumber && `, batch ${batchNumber}`} (${what})`;

  return { stock, kind, from, to, quantity, changes, costPrice: product.costPrice, serialIds, done: `${KINDS[kind].done}: ${detail}${named}`, asked: `${KINDS[kind].label}: ${detail}${named}` };
}

type Checked = Extract<Awaited<ReturnType<typeof checkAdjustment>>, { stock: unknown }>;

/** Changes the stock and writes its history. Call it in the same transaction as checkAdjustment. `userId` is who made the correction. */
export async function saveAdjustment(db: Prisma.TransactionClient, organizationId: string, userId: string, input: AdjustmentInput, checked: Checked) {
  const { stock, kind, from, to, quantity, changes, costPrice, serialIds } = checked;
  const { warehouseId, productId, batchNumber } = stock;
  const place = { organizationId, warehouseId, productId, batchNumber, userId };

  const { id } = await db.stockAdjustment.create({
    data: { ...place, kind, reason: input.reason as AdjustmentReason, note: input.note || null, fromCondition: from, toCondition: to, quantity },
    select: { id: true },
  });
  await db.stock.update({
    where: { id: stock.id, organizationId },
    data: Object.fromEntries(changes.map((change) => [CONDITION_COLUMN[change.condition], { increment: change.quantity }])),
  });

  const { _sum: totals } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true, damaged: true, quarantined: true } });
  await db.stockMovement.createMany({
    data: changes.map((change) => ({
      ...place,
      ...change,
      adjustmentId: id,
      type: "ADJUSTMENT" as const,
      expiryDate: stock.expiryDate,
      balance: totals[CONDITION_COLUMN[change.condition]] ?? 0,
      unitCost: costPrice,
    })),
  });
  // Checked under the product lock just before, so they are all still there.
  await moveSerials(db, { organizationId, productId, warehouseId, ids: serialIds, from: ["IN_STOCK", "RETURNED"], data: { status: "REMOVED" } });
  return id;
}

/** Requests waiting for a decision, oldest first. Only the first 50 are sent: deciding them brings up the rest. */
export async function listPendingAdjustments({ organizationId, userId }: ApiMember): Promise<PendingAdjustments> {
  const where = { organizationId, status: "PENDING" } as const;
  const [total, rows] = await Promise.all([
    prisma.adjustmentRequest.count({ where }),
    prisma.adjustmentRequest.findMany({ where, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 50, include: { requestedBy: { select: { name: true } } } }),
  ]);

  return {
    total,
    requests: rows.map((row) => {
      const { reason, note } = row.payload as AdjustmentInput;
      return {
        id: row.id,
        summary: row.summary,
        reason: reason as AdjustmentReason,
        note: note || null,
        requestedBy: row.requestedBy.name,
        mine: row.requestedById === userId,
        createdAt: row.createdAt.toISOString(),
      };
    }),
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
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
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

  const serials = await prisma.serialNumber.findMany({
    where: { organizationId, productId: { in: rows.map((row) => row.productId) }, status: { in: ["IN_STOCK", "RETURNED"] } },
    orderBy: { serial: "asc" },
    select: { id: true, serial: true, productId: true, warehouseId: true },
  });

  return rows.map(({ id, product, warehouse, warehouseId, batchNumber, expiryDate, available, damaged, quarantined }) => ({
    id,
    product,
    warehouse: warehouse.name,
    batchNumber,
    expired: expiryDate !== null && expiryDate < today,
    amounts: { AVAILABLE: available.toString(), DAMAGED: damaged.toString(), QUARANTINED: quarantined.toString() },
    serials: serials.filter((row) => row.productId === product.id && row.warehouseId === warehouseId).map(({ id, serial }) => ({ id, serial })),
  }));
}
