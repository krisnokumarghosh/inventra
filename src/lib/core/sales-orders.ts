import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { readDisplaySettings } from "@/lib/core/settings";
import { pageOf } from "@/lib/core/page";
import { kindsFor } from "@/lib/return";
import { prisma } from "@/lib/prisma";
import { taxOf, totalOf } from "@/lib/purchase-order";
import { SALES_STATUS, type ReservationList, type SalesOptions, type SalesOrderDetails, type SalesOrderInput, type SalesOrderList } from "@/lib/sales-order";
import { todayIn } from "@/lib/stock";

const zero = new Prisma.Decimal(0);
const insensitive = "insensitive" as const;
/** Confirmed orders that still have something to send. */
const isOpen = (status: string) => status === "CONFIRMED" || status === "PARTIALLY_SENT";

/** "so-0012", "SO12" and "12" all find order 12. */
const numberIn = (search: string) => /^(?:so-?)?0*(\d{1,9})$/i.exec(search)?.[1];

export async function listSalesOrders({ organizationId }: ApiMember, params: URLSearchParams): Promise<SalesOrderList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const digits = numberIn(search);
  const status = params.get("status") ?? "";
  const where: Prisma.SalesOrderWhereInput = {
    organizationId,
    ...(Object.hasOwn(SALES_STATUS, status) && { status: status as keyof typeof SALES_STATUS }),
    ...(search && { OR: [{ customerName: { contains: search, mode: insensitive } }, ...(digits ? [{ number: Number(digits) }] : [])] }),
  };

  const total = await prisma.salesOrder.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.SalesOrderOrderByWithRelationInput[] =
    sort === "customer" ? [{ customerName: direction }, { number: "desc" }] : sort === "due" ? [{ dueDate: { sort: direction, nulls: "last" } }, { number: "desc" }] : [{ number: sort === "number" ? direction : "desc" }];

  const rows = await prisma.salesOrder.findMany({
    where,
    orderBy,
    skip,
    take,
    include: { items: { select: { quantity: true, dispatched: true, unitPrice: true, reservations: { select: { quantity: true } } } } },
  });

  return {
    orders: rows.map(({ id, number, customerName, status, dueDate, createdAt, items }) => ({
      id,
      number,
      customer: customerName,
      status,
      backorder: isOpen(status) && items.some((item) => item.reservations.reduce((sum, { quantity }) => sum.plus(quantity), item.dispatched).lt(item.quantity)),
      dueDate: dueDate?.toISOString() ?? null,
      createdAt: createdAt.toISOString(),
      total: totalOf(items.map((item) => ({ quantity: item.quantity.toString(), price: item.unitPrice.toString() }))),
    })),
    total,
    page,
    pages,
  };
}

/** Null when the organization has no such order. */
export async function getSalesOrder({ organizationId, role }: ApiMember, id: string): Promise<SalesOrderDetails | null> {
  const order = await prisma.salesOrder.findFirst({
    where: { id, organizationId },
    include: {
      warehouse: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
      items: {
        orderBy: { product: { name: "asc" } },
        include: { product: { select: { name: true, sku: true, image: true, unit: true } }, reservations: { include: { stock: { select: { batchNumber: true } } } } },
      },
    },
  });
  if (!order) return null;

  const history = await prisma.auditLog.findMany({
    where: { organizationId, entity: "salesOrder", entityId: id, success: true },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
  });

  const items = order.items.map(({ productId, product, quantity, dispatched, unitPrice, reservations }) => {
    const held = reservations.reduce((sum, reservation) => sum.plus(reservation.quantity), zero);
    const line = { quantity: quantity.toString(), price: unitPrice.toString() };
    return {
      productId,
      ...product,
      ...line,
      total: totalOf([line]),
      held: held.toString(),
      sent: dispatched.toString(),
      backorder: (isOpen(order.status) ? quantity.minus(dispatched).minus(held) : zero).toString(),
      batches: reservations.map(({ stock }) => stock.batchNumber).filter(Boolean),
    };
  });

  const returns = kindsFor(role).includes("sales")
    ? await prisma.salesReturn.findMany({ where: { organizationId, salesOrderId: id }, orderBy: { number: "desc" }, select: { id: true, number: true, status: true, createdAt: true } })
    : [];
  const { taxRate } = await readDisplaySettings(organizationId);
  const { number, warehouse, customerName, customerPhone, status, dueDate, note, createdBy, createdAt } = order;
  return {
    order: {
      id,
      number,
      warehouse,
      customerName,
      customerPhone,
      status,
      dueDate: dueDate?.toISOString() ?? null,
      note,
      createdBy: createdBy.name,
      createdAt: createdAt.toISOString(),
      total: totalOf(items),
      tax: taxOf(totalOf(items), taxRate),
    },
    items,
    history: history.map((entry) => ({ id: entry.id, summary: entry.summary, user: entry.user.name, createdAt: entry.createdAt.toISOString() })),
    returns: returns.map((entry) => ({ ...entry, createdAt: entry.createdAt.toISOString() })),
  };
}

export async function getSalesOptions({ organizationId, timezone }: ApiMember): Promise<SalesOptions> {
  const today = new Date(todayIn(timezone));
  const [warehouses, products, sums] = await Promise.all([
    prisma.warehouse.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.product.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, sku: true, unit: true, sellingPrice: true } }),
    prisma.stock.groupBy({
      by: ["productId", "warehouseId"],
      where: { organizationId, available: { gt: 0 }, OR: [{ expiryDate: null }, { expiryDate: { gte: today } }] },
      _sum: { available: true },
    }),
  ]);

  return {
    warehouses,
    products: products.map(({ sellingPrice, ...product }) => ({
      ...product,
      price: sellingPrice.toString(),
      available: Object.fromEntries(sums.filter((row) => row.productId === product.id).map((row) => [row.warehouseId, String(row._sum.available)])),
    })),
  };
}

/** Reads the request body without trusting its shape. */
export async function readSalesInput(request: Request): Promise<SalesOrderInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines.slice(0, 200) : [];

  return {
    customerName: text(body?.customerName),
    customerPhone: text(body?.customerPhone),
    warehouseId: text(body?.warehouseId),
    dueDate: text(body?.dueDate),
    note: text(body?.note),
    lines: lines.map((line) => {
      const { productId, quantity, price } = (line ?? {}) as Record<string, unknown>;
      return { productId: text(productId), quantity: text(quantity), price: text(price) };
    }),
  };
}

/** Everything held right now, for all confirmed orders. */
export async function listReservations({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<ReservationList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const digits = numberIn(search);
  const contains = { contains: search, mode: insensitive };
  const where: Prisma.StockReservationWhereInput = {
    organizationId,
    ...(search && {
      OR: [{ item: { product: { name: contains } } }, { item: { salesOrder: { customerName: contains } } }, ...(digits ? [{ item: { salesOrder: { number: Number(digits) } } }] : [])],
    }),
  };

  const total = await prisma.stockReservation.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const rows = await prisma.stockReservation.findMany({
    where,
    orderBy: [sort === "product" ? { item: { product: { name: direction } } } : sort === "order" ? { item: { salesOrder: { number: direction } } } : { createdAt: "desc" }, { id: "asc" }],
    skip,
    take,
    include: {
      stock: { select: { batchNumber: true, expiryDate: true, warehouse: { select: { name: true } } } },
      item: { select: { product: { select: { name: true, unit: true } }, salesOrder: { select: { id: true, number: true, customerName: true } } } },
    },
  });
  const today = new Date(todayIn(timezone));

  return {
    reservations: rows.map(({ id, quantity, createdAt, stock, item }) => ({
      id,
      orderId: item.salesOrder.id,
      number: item.salesOrder.number,
      customer: item.salesOrder.customerName,
      product: item.product.name,
      unit: item.product.unit,
      batchNumber: stock.batchNumber,
      expiryDate: stock.expiryDate?.toISOString() ?? null,
      expired: stock.expiryDate !== null && stock.expiryDate < today,
      warehouse: stock.warehouse.name,
      quantity: quantity.toString(),
      createdAt: createdAt.toISOString(),
    })),
    total,
    page,
    pages,
  };
}
