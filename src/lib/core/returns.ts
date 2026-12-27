import { Prisma } from "@/generated/prisma/client";
import { ReturnStatus } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { canSeeCost } from "@/lib/product";
import { canInspectReturns, kindsFor, type ReturnDetails, type ReturnKind, type ReturnList, type ReturnableOrder } from "@/lib/return";
import { todayIn } from "@/lib/stock";

type Db = Prisma.TransactionClient;

const zero = new Prisma.Decimal(0);
const insensitive = "insensitive" as const;
const sum = (rows: { quantity: Prisma.Decimal }[]) => rows.reduce((total, row) => total.plus(row.quantity), zero);

/** Orders with something that can still be returned, newest first. A transaction passes itself as `db`. */
export async function listReturnable({ organizationId }: ApiMember, kind: ReturnKind, orderId?: string, db: Db = prisma): Promise<ReturnableOrder[]> {
  if (kind === "sales") {
    const orders = await db.salesOrder.findMany({
      where: { organizationId, id: orderId, items: { some: { dispatched: { gt: 0 } } } },
      orderBy: { number: "desc" },
      take: 200,
      include: {
        items: {
          where: { dispatched: { gt: 0 } },
          orderBy: { product: { name: "asc" } },
          include: { product: { select: { name: true, sku: true, unit: true } }, returnItems: { where: { salesReturn: { status: { not: "REJECTED" } } }, select: { quantity: true } } },
        },
      },
    });
    return orders.flatMap(({ id, number, customerName, items }) => {
      const lines = items.flatMap((item) => {
        const open = item.dispatched.minus(sum(item.returnItems));
        if (open.lte(0)) return [];
        const { name, sku, unit } = item.product;
        const max = open.toString();
        return [{ key: item.id, product: name, sku, unit, note: `${item.dispatched} sent`, max, group: item.id, groupMax: max }];
      });
      return lines.length === 0 ? [] : [{ id, number, party: customerName, lines }];
    });
  }

  const orders = await db.purchaseOrder.findMany({
    where: { organizationId, id: orderId, receipts: { some: {} } },
    orderBy: { number: "desc" },
    take: 200,
    include: {
      supplier: { select: { name: true } },
      receipts: { select: { items: { select: { productId: true, batchNumber: true, quantity: true, damaged: true } } } },
      returns: { select: { items: { select: { productId: true, quantity: true, stock: { select: { batchNumber: true } } } } } },
    },
  });

  /** Per order, what was received and not yet sent back, by product and batch. */
  const open = orders.map((order) => {
    const left = new Map<string, { productId: string; batchNumber: string; quantity: Prisma.Decimal }>();
    for (const item of order.receipts.flatMap((receipt) => receipt.items)) {
      const key = `${item.productId}:${item.batchNumber}`;
      const before = left.get(key)?.quantity ?? zero;
      left.set(key, { productId: item.productId, batchNumber: item.batchNumber, quantity: before.plus(item.quantity).plus(item.damaged) });
    }
    for (const item of order.returns.flatMap((entry) => entry.items)) {
      const found = left.get(`${item.productId}:${item.stock.batchNumber}`);
      if (found) found.quantity = found.quantity.minus(item.quantity);
    }
    return { order, left: [...left].filter(([, entry]) => entry.quantity.gt(0)) };
  });

  const productIds = [...new Set(open.flatMap(({ left }) => left.map(([, entry]) => entry.productId)))];
  const stock = await db.stock.findMany({
    where: { organizationId, productId: { in: productIds }, warehouse: { status: "ACTIVE" }, OR: [{ available: { gt: 0 } }, { damaged: { gt: 0 } }, { quarantined: { gt: 0 } }] },
    orderBy: [{ product: { name: "asc" } }, { warehouse: { name: "asc" } }, { batchNumber: "asc" }],
    include: { warehouse: { select: { name: true } }, product: { select: { name: true, sku: true, unit: true } } },
  });
  // Units a customer sent back and that were set aside are marked "returned", and can still go to the supplier.
  const serials = await db.serialNumber.findMany({
    where: { organizationId, productId: { in: productIds }, status: { in: ["IN_STOCK", "RETURNED"] }, product: { tracksSerial: true } },
    orderBy: { serial: "asc" },
    select: { id: true, serial: true, productId: true, warehouseId: true },
  });
  const onRecord = (productId: string, warehouseId: string) => serials.filter((row) => row.productId === productId && row.warehouseId === warehouseId).map(({ id, serial }) => ({ id, serial }));

  return open.flatMap(({ order, left }) => {
    const remaining = new Map(left);
    const lines = stock.flatMap((row) => {
      const group = `${row.productId}:${row.batchNumber}`;
      const entry = remaining.get(group);
      if (!entry) return [];
      const conditions = [
        ["AVAILABLE", row.available, "free"],
        ["DAMAGED", row.damaged, "damaged"],
        ["QUARANTINED", row.quarantined, "quarantined"],
      ] as const;
      const options = onRecord(row.productId, row.warehouseId);
      return conditions.flatMap(([condition, amount, word]) => {
        if (amount.lte(0)) return [];
        const { name, sku, unit } = row.product;
        const note = [row.warehouse.name, row.batchNumber && `batch ${row.batchNumber}`, `${amount} ${word}`, `${entry.quantity} received and kept`].filter(Boolean).join(" · ");
        return [{ key: `${row.id}:${condition}`, product: name, sku, unit, note, max: Prisma.Decimal.min(amount, entry.quantity).toString(), group, groupMax: entry.quantity.toString(), ...(options.length > 0 && { serials: { key: `${row.productId}:${row.warehouseId}`, warehouse: row.warehouse.name, options } }) }];
      });
    });
    return lines.length === 0 ? [] : [{ id: order.id, number: order.number, party: order.supplier.name, lines }];
  });
}

export async function listReturns({ organizationId, role }: ApiMember, params: URLSearchParams): Promise<ReturnList> {
  const kinds = kindsFor(role);
  const kind = kinds.find((value) => value === params.get("view")) ?? kinds[0];
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  // "SR-3" or "RTV-3" finds that return, "SO-3" or "PO-3" the returns of that order, "3" both.
  const [, prefix = "", digits] = /^(sr-?|rtv-?|so-?|po-?)?0*(\d{1,9})$/i.exec(search) ?? [];
  const byNumber = digits && !/^(so|po)/i.test(prefix);
  const byOrder = digits && !/^(sr|rtv)/i.test(prefix);
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const sort = params.get("sort");
  const numberOrder: { number: Prisma.SortOrder } = { number: sort === "number" ? direction : "desc" };

  if (kind === "sales") {
    const status = params.get("status") ?? "";
    const where: Prisma.SalesReturnWhereInput = {
      organizationId,
      ...(Object.hasOwn(ReturnStatus, status) && { status: status as ReturnStatus }),
      ...(search && {
        OR: [
          { salesOrder: { customerName: { contains: search, mode: insensitive } } },
          ...(byNumber ? [{ number: Number(digits) }] : []),
          ...(byOrder ? [{ salesOrder: { number: Number(digits) } }] : []),
        ],
      }),
    };
    const total = await prisma.salesReturn.count({ where });
    const { page, pages, skip, take } = await pageOf(params.get("page"), total);
    const rows = await prisma.salesReturn.findMany({
      where,
      orderBy: sort === "party" ? [{ salesOrder: { customerName: direction } }, { number: "desc" }] : [numberOrder],
      skip,
      take,
      include: { salesOrder: { select: { number: true, customerName: true } }, _count: { select: { items: true } } },
    });
    return {
      kind,
      items: rows.map(({ id, number, status, createdAt, salesOrder, _count }) => ({ id, number, orderNumber: salesOrder.number, party: salesOrder.customerName, status, createdAt: createdAt.toISOString(), lines: _count.items })),
      total,
      page,
      pages,
    };
  }

  const where: Prisma.PurchaseReturnWhereInput = {
    organizationId,
    ...(search && {
      OR: [
        { purchaseOrder: { supplier: { name: { contains: search, mode: insensitive } } } },
        ...(byNumber ? [{ number: Number(digits) }] : []),
        ...(byOrder ? [{ purchaseOrder: { number: Number(digits) } }] : []),
      ],
    }),
  };
  const total = await prisma.purchaseReturn.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.purchaseReturn.findMany({
    where,
    orderBy: sort === "party" ? [{ purchaseOrder: { supplier: { name: direction } } }, { number: "desc" }] : [numberOrder],
    skip,
    take,
    include: { purchaseOrder: { select: { number: true, supplier: { select: { name: true } } } }, _count: { select: { items: true } } },
  });
  return {
    kind,
    items: rows.map(({ id, number, createdAt, purchaseOrder, _count }) => ({ id, number, orderNumber: purchaseOrder.number, party: purchaseOrder.supplier.name, status: "COMPLETED", createdAt: createdAt.toISOString(), lines: _count.items })),
    total,
    page,
    pages,
  };
}

/** Per order line, the parts of sent parcels that have not come back. The batch expiring first comes first. */
export async function sentParts(organizationId: string, salesOrderId: string, db: Db = prisma) {
  const [sent, returned] = await Promise.all([
    db.dispatchItem.findMany({
      where: { organizationId, dispatch: { salesOrderId, status: "SENT" } },
      orderBy: [{ stock: { expiryDate: { sort: "asc", nulls: "last" } } }, { dispatch: { number: "desc" } }],
      select: { dispatchId: true, itemId: true, stockId: true, quantity: true, item: { select: { productId: true } }, stock: { select: { batchNumber: true, expiryDate: true } } },
    }),
    db.stockMovement.findMany({
      where: { organizationId, type: "RETURN", dispatch: { salesOrderId } },
      select: { dispatchId: true, productId: true, batchNumber: true, quantity: true },
    }),
  ]);

  return sent.flatMap(({ dispatchId, itemId, stockId, quantity, item, stock }) => {
    const back = returned.filter((row) => row.dispatchId === dispatchId && row.productId === item.productId && row.batchNumber === stock.batchNumber);
    const open = quantity.minus(sum(back));
    return open.gt(0) ? [{ dispatchId, itemId, stockId, batchNumber: stock.batchNumber, expiryDate: stock.expiryDate, quantity: open }] : [];
  });
}

/** Null when the organization has no such return, or the role may not see that kind. */
export async function getReturn({ organizationId, role, timezone }: ApiMember, id: string): Promise<ReturnDetails | null> {
  const person = { select: { name: true } };
  const kinds = kindsFor(role);
  const found = kinds.includes("sales")
    ? await prisma.salesReturn.findFirst({
        where: { id, organizationId },
        include: {
          createdBy: person,
          decidedBy: person,
          salesOrder: { select: { number: true, customerName: true, warehouseId: true, warehouse: { select: { name: true } } } },
          items: { orderBy: { salesOrderItem: { product: { name: "asc" } } }, include: { salesOrderItem: { select: { productId: true, product: { select: { name: true, sku: true, unit: true, tracksSerial: true } } } } } },
        },
      })
    : null;

  if (found) {
    const { number, reason, status, createdAt, decidedAt, salesOrder, salesOrderId } = found;
    const parts = status === "REQUESTED" && canInspectReturns(role) ? await sentParts(organizationId, salesOrderId) : [];
    const today = new Date(todayIn(timezone));
    const tracked = status === "REQUESTED" && canInspectReturns(role) ? found.items.filter((item) => item.salesOrderItem.product.tracksSerial).map((item) => item.salesOrderItem.productId) : [];
    const sold =
      tracked.length > 0
        ? await prisma.serialNumber.findMany({
            where: { organizationId, warehouseId: salesOrder.warehouseId, status: "SOLD", productId: { in: tracked } },
            orderBy: { serial: "asc" },
            select: { id: true, serial: true, productId: true },
          })
        : [];
    return {
      kind: "sales",
      number,
      orderNumber: salesOrder.number,
      party: salesOrder.customerName,
      reason,
      status,
      createdBy: found.createdBy.name,
      createdAt: createdAt.toISOString(),
      decidedBy: found.decidedBy?.name ?? null,
      decidedAt: decidedAt?.toISOString() ?? null,
      total: null,
      items: found.items.map(({ id, quantity, disposition, salesOrderItemId, salesOrderItem: { productId, product } }) => {
        const batches = new Map<string, { batchNumber: string; expiryDate: string | null; expired: boolean; quantity: Prisma.Decimal }>();
        for (const part of parts.filter((part) => part.itemId === salesOrderItemId)) {
          const before = batches.get(part.batchNumber)?.quantity ?? zero;
          const expired = part.expiryDate !== null && part.expiryDate < today;
          batches.set(part.batchNumber, { batchNumber: part.batchNumber, expiryDate: part.expiryDate?.toISOString() ?? null, expired, quantity: before.plus(part.quantity) });
        }
        return {
          id,
          product: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity: quantity.toString(),
          condition: disposition,
          warehouse: salesOrder.warehouse.name,
          batchNumber: "",
          value: null,
          batches: [...batches.values()].map((batch) => ({ ...batch, quantity: batch.quantity.toString() })),
          serials: sold.filter((row) => row.productId === productId).map(({ id, serial }) => ({ id, serial })),
        };
      }),
    };
  }

  if (!kinds.includes("purchase")) return null;
  const back = await prisma.purchaseReturn.findFirst({
    where: { id, organizationId },
    include: {
      createdBy: person,
      purchaseOrder: { select: { number: true, supplier: { select: { name: true } } } },
      items: { orderBy: { product: { name: "asc" } }, include: { product: { select: { name: true, sku: true, unit: true } }, stock: { select: { batchNumber: true, warehouse: { select: { name: true } } } } } },
    },
  });
  if (!back) return null;

  const seesCost = canSeeCost(role);
  const values = back.items.map((item) => item.quantity.mul(item.unitCost).toDecimalPlaces(2));
  return {
    kind: "purchase",
    number: back.number,
    orderNumber: back.purchaseOrder.number,
    party: back.purchaseOrder.supplier.name,
    reason: back.reason,
    status: "COMPLETED",
    createdBy: back.createdBy.name,
    createdAt: back.createdAt.toISOString(),
    decidedBy: null,
    decidedAt: null,
    total: seesCost ? values.reduce((total, value) => total.plus(value), zero).toFixed(2) : null,
    items: back.items.map((item, index) => ({
      id: item.id,
      product: item.product.name,
      sku: item.product.sku,
      unit: item.product.unit,
      quantity: item.quantity.toString(),
      condition: item.condition,
      warehouse: item.stock.warehouse.name,
      batchNumber: item.stock.batchNumber,
      value: seesCost ? values[index].toFixed(2) : null,
      batches: [],
      serials: [],
    })),
  };
}
