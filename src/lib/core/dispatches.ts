import { Prisma } from "@/generated/prisma/client";
import { DISPATCH_STATUS, type DispatchDetails, type DispatchList, type ReadyOrder } from "@/lib/dispatch";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";

const zero = new Prisma.Decimal(0);
const insensitive = "insensitive" as const;

/** Orders with held stock that is not packed yet. The ones needed first come first. A transaction passes itself as `db`. */
export async function listReady({ organizationId, timezone }: ApiMember, orderId?: string, db: Prisma.TransactionClient = prisma): Promise<ReadyOrder[]> {
  const orders = await db.salesOrder.findMany({
    where: { organizationId, id: orderId, status: { in: ["CONFIRMED", "PARTIALLY_SENT"] }, items: { some: { reservations: { some: {} } } } },
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { number: "asc" }],
    take: 100,
    include: {
      warehouse: { select: { name: true } },
      items: {
        orderBy: { product: { name: "asc" } },
        include: {
          product: { select: { name: true, sku: true, unit: true } },
          reservations: { include: { stock: { select: { batchNumber: true, expiryDate: true } } } },
          dispatchItems: { where: { dispatch: { status: "PACKED" } }, select: { stockId: true, quantity: true } },
        },
      },
    },
  });
  const today = new Date(todayIn(timezone));

  return orders.flatMap(({ id, number, customerName, warehouse, dueDate, items }) => {
    const lines = items.flatMap((item) =>
      item.reservations.flatMap(({ stockId, quantity, stock }) => {
        const open = quantity.minus(item.dispatchItems.filter((packed) => packed.stockId === stockId).reduce((sum, packed) => sum.plus(packed.quantity), zero));
        if (open.lte(0)) return [];
        const { name, sku, unit } = item.product;
        const expired = stock.expiryDate !== null && stock.expiryDate < today;
        return [{ itemId: item.id, stockId, product: name, sku, unit, batchNumber: stock.batchNumber, expiryDate: stock.expiryDate?.toISOString() ?? null, expired, quantity: open.toString() }];
      }),
    );
    return lines.length === 0 ? [] : [{ id, number, customer: customerName, warehouse: warehouse.name, dueDate: dueDate?.toISOString() ?? null, lines }];
  });
}

export async function listDispatches(member: ApiMember, params: URLSearchParams): Promise<DispatchList> {
  const { organizationId } = member;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  // "DN-0012" finds that dispatch, "SO-0012" the dispatches of that order, "12" both.
  const [, prefix, digits] = /^(dn-?|so-?)?0*(\d{1,9})$/i.exec(search) ?? [];
  const status = params.get("status") ?? "";
  const where: Prisma.DispatchWhereInput = {
    organizationId,
    ...(Object.hasOwn(DISPATCH_STATUS, status) && { status: status as keyof typeof DISPATCH_STATUS }),
    ...(search && {
      OR: [
        { salesOrder: { customerName: { contains: search, mode: insensitive } } },
        ...(digits && !prefix?.toLowerCase().startsWith("so") ? [{ number: Number(digits) }] : []),
        ...(digits && !prefix?.toLowerCase().startsWith("dn") ? [{ salesOrder: { number: Number(digits) } }] : []),
      ],
    }),
  };

  const total = await prisma.dispatch.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.DispatchOrderByWithRelationInput[] =
    sort === "customer" ? [{ salesOrder: { customerName: direction } }, { number: "desc" }] : [{ number: sort === "number" ? direction : "desc" }];

  const [rows, ready] = await Promise.all([
    prisma.dispatch.findMany({ where, orderBy, skip, take, include: { salesOrder: { select: { number: true, customerName: true, warehouse: { select: { name: true } } } } } }),
    listReady(member),
  ]);

  return {
    ready,
    dispatches: rows.map(({ id, number, status, createdAt, sentAt, salesOrder }) => ({
      id,
      number,
      orderNumber: salesOrder.number,
      customer: salesOrder.customerName,
      warehouse: salesOrder.warehouse.name,
      status,
      createdAt: createdAt.toISOString(),
      sentAt: sentAt?.toISOString() ?? null,
    })),
    total,
    page,
    pages,
  };
}

/** Null when the organization has no such dispatch. */
export async function getDispatch({ organizationId, timezone }: ApiMember, id: string): Promise<DispatchDetails | null> {
  const dispatch = await prisma.dispatch.findFirst({
    where: { id, organizationId },
    include: {
      packedBy: { select: { name: true } },
      sentBy: { select: { name: true } },
      salesOrder: { select: { number: true, customerName: true, customerPhone: true, note: true, warehouseId: true, warehouse: { select: { name: true } } } },
      items: {
        orderBy: { item: { product: { name: "asc" } } },
        include: { item: { select: { productId: true, product: { select: { name: true, sku: true, unit: true, tracksSerial: true } } } }, stock: { select: { batchNumber: true, expiryDate: true } } },
      },
    },
  });
  if (!dispatch) return null;

  const { number, status, note, createdAt, sentAt, packedBy, sentBy, salesOrder } = dispatch;
  const today = new Date(todayIn(timezone));
  const tracked = status === "PACKED" ? dispatch.items.filter(({ item }) => item.product.tracksSerial) : [];
  const serials = await Promise.all(
    [...new Set(tracked.map(({ item }) => item.productId))].map(async (productId) => {
      const lines = tracked.filter(({ item }) => item.productId === productId);
      const quantity = lines.reduce((sum, line) => sum + Number(line.quantity), 0);
      const options = await prisma.serialNumber.findMany({
        where: { organizationId, productId, warehouseId: salesOrder.warehouseId, status: "IN_STOCK" },
        orderBy: { serial: "asc" },
        take: 2000,
        select: { id: true, serial: true },
      });
      return { productId, product: lines[0].item.product.name, quantity, needed: Math.min(quantity, options.length), options };
    }),
  );

  return {
    serials: serials.filter(({ needed }) => needed > 0),
    dispatch: {
      id,
      number,
      orderNumber: salesOrder.number,
      customerName: salesOrder.customerName,
      customerPhone: salesOrder.customerPhone,
      orderNote: salesOrder.note,
      warehouse: salesOrder.warehouse.name,
      status,
      note,
      packedBy: packedBy.name,
      createdAt: createdAt.toISOString(),
      sentBy: sentBy?.name ?? null,
      sentAt: sentAt?.toISOString() ?? null,
    },
    items: dispatch.items.map(({ id, quantity, item, stock }) => ({
      id,
      product: item.product.name,
      sku: item.product.sku,
      unit: item.product.unit,
      batchNumber: stock.batchNumber,
      expiryDate: stock.expiryDate?.toISOString() ?? null,
      expired: status === "PACKED" && stock.expiryDate !== null && stock.expiryDate < today,
      quantity: quantity.toString(),
    })),
  };
}
