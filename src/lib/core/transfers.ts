import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { readSerialIds } from "@/lib/core/serials";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";
import { TRANSFER_ACTIONS, TRANSFER_STATUS, type ArrivalLine, type TransferActionInput, type TransferDetails, type TransferInput, type TransferList, type TransferOptions } from "@/lib/transfer";

/** Newest first, unless a warehouse column is sorted. */
export async function listTransfers({ organizationId }: ApiMember, params: URLSearchParams): Promise<TransferList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const digits = /^(?:tr-?)?0*(\d{1,9})$/i.exec(search)?.[1];
  const status = params.get("status") ?? "";
  const name = { name: { contains: search, mode: "insensitive" as const } };

  const where: Prisma.StockTransferWhereInput = {
    organizationId,
    ...(Object.hasOwn(TRANSFER_STATUS, status) && { status: status as keyof typeof TRANSFER_STATUS }),
    ...(search && { OR: [{ fromWarehouse: name }, { toWarehouse: name }, ...(digits ? [{ number: Number(digits) }] : [])] }),
  };

  const total = await prisma.stockTransfer.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.StockTransferOrderByWithRelationInput[] =
    sort === "from" ? [{ fromWarehouse: { name: direction } }, { number: "desc" }] : sort === "to" ? [{ toWarehouse: { name: direction } }, { number: "desc" }] : [{ number: sort === "number" ? direction : "desc" }];

  const rows = await prisma.stockTransfer.findMany({
    where,
    orderBy,
    skip,
    take,
    include: { fromWarehouse: { select: { name: true } }, toWarehouse: { select: { name: true } }, _count: { select: { items: true } } },
  });

  return {
    transfers: rows.map(({ id, number, fromWarehouse, toWarehouse, status, createdAt, _count }) => ({
      id,
      number,
      from: fromWarehouse.name,
      to: toWarehouse.name,
      status,
      products: _count.items,
      createdAt: createdAt.toISOString(),
    })),
    total,
    page,
    pages,
  };
}

/** Null when the organization has no such transfer. */
export async function getTransfer({ organizationId }: ApiMember, id: string, db: Prisma.TransactionClient = prisma): Promise<TransferDetails | null> {
  const transfer = await db.stockTransfer.findFirst({
    where: { id, organizationId },
    include: {
      fromWarehouse: { select: { name: true } },
      toWarehouse: { select: { name: true } },
      requestedBy: { select: { name: true } },
      items: { orderBy: [{ product: { name: "asc" } }, { batchNumber: "asc" }], include: { product: { select: { name: true, sku: true, image: true, unit: true, tracksSerial: true } } } },
    },
  });
  if (!transfer) return null;

  const history = await db.auditLog.findMany({
    where: { organizationId, entity: "transfer", entityId: id, success: true },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
  });

  const { number, fromWarehouse, toWarehouse, status, note, requestedBy, createdAt, fromWarehouseId } = transfer;
  const tracked = TRANSFER_ACTIONS.receive.from.includes(status) ? transfer.items.filter((item) => item.product.tracksSerial) : [];
  const onRecord =
    tracked.length > 0
      ? await db.serialNumber.findMany({
          where: { organizationId, warehouseId: fromWarehouseId, status: "IN_STOCK", productId: { in: tracked.map((item) => item.productId) } },
          orderBy: { serial: "asc" },
          select: { id: true, serial: true, productId: true },
        })
      : [];
  return {
    transfer: { id, number, from: fromWarehouse.name, to: toWarehouse.name, status, note, requestedBy: requestedBy.name, createdAt: createdAt.toISOString() },
    serials: [...new Map(tracked.map((item) => [item.productId, item.product.name]))].map(([productId, product]) => ({
      productId,
      product,
      options: onRecord.filter((row) => row.productId === productId).map(({ id, serial }) => ({ id, serial })),
    })),
    items: transfer.items.map(({ id, productId, product: { name, sku, image, unit }, batchNumber, expiryDate, quantity, received, damaged, missing }) => ({
      id,
      productId,
      name,
      sku,
      image,
      unit,
      batchNumber,
      expiryDate: expiryDate?.toISOString() ?? null,
      quantity: quantity.toString(),
      received: received.toString(),
      damaged: damaged.toString(),
      missing: missing.toString(),
      remaining: quantity.minus(received).minus(damaged).minus(missing).toString(),
    })),
    history: history.map((entry) => ({ id: entry.id, summary: entry.summary, user: entry.user.name, createdAt: entry.createdAt.toISOString() })),
  };
}

export async function getTransferOptions({ organizationId, timezone }: ApiMember, db: Prisma.TransactionClient = prisma): Promise<TransferOptions> {
  const today = new Date(todayIn(timezone));
  const warehouses = await db.warehouse.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const stock = await db.stock.findMany({
    where: { organizationId, available: { gt: 0 }, warehouse: { status: "ACTIVE" }, OR: [{ expiryDate: null }, { expiryDate: { gte: today } }] },
    orderBy: [{ product: { name: "asc" } }, { expiryDate: "asc" }, { batchNumber: "asc" }],
    include: { product: { select: { name: true, sku: true, unit: true } } },
  });

  return {
    warehouses,
    stock: stock.map(({ id, warehouseId, product, batchNumber, available }) => ({ id, warehouseId, ...product, batchNumber, available: available.toString() })),
  };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.slice(0, 200).map((line) => (line ?? {}) as Record<string, unknown>) : []);

/** Reads the request body without trusting its shape. */
export async function readTransferInput(request: Request): Promise<TransferInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  return {
    fromId: text(body?.fromId),
    toId: text(body?.toId),
    note: text(body?.note),
    lines: list(body?.lines).map((line) => ({ stockId: text(line.stockId), quantity: text(line.quantity) })),
  };
}

export async function readTransferAction(request: Request) {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const lines: ArrivalLine[] = list(body?.lines).map((line) => ({ itemId: text(line.itemId), quantity: text(line.quantity), damaged: text(line.damaged), expected: text(line.expected) }));
  return { action: text(body?.action) as TransferActionInput["action"], lines, serialIds: readSerialIds(body?.serialIds) };
}
