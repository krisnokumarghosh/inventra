import { Prisma } from "@/generated/prisma/client";
import type { ProductUnit, PurchaseOrderStatus } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { suggestedQuantities } from "@/lib/core/reorder";
import { readDisplaySettings } from "@/lib/core/settings";
import { pageOf } from "@/lib/core/page";
import { kindsFor } from "@/lib/return";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUS, orderCode, taxOf, totalOf, type PurchaseOrderDetails, type PurchaseOrderInput, type PurchaseOrderList, type PurchaseOrderOptions } from "@/lib/purchase-order";

const { sql, empty } = Prisma;

type ListRow = { id: string; number: number; supplier: string; status: PurchaseOrderStatus; expectedDate: Date | null; createdAt: Date; lines: number; total: string };

/** The organization's orders: searched, filtered, sorted and split into pages. Newest first unless asked otherwise. */
export async function listPurchaseOrders({ organizationId }: ApiMember, params: URLSearchParams): Promise<PurchaseOrderList> {
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const status = params.get("status");
  const wanted = status && Object.hasOwn(ORDER_STATUS, status) ? status : null;
  /** "PO-0012" and "12" both find order 12. */
  const digits = /^(?:po-?)?0*(\d{1,9})$/.exec(search)?.[1];

  const where = sql`o."organizationId" = ${organizationId}
    ${wanted ? sql`AND o.status::text = ${wanted}` : empty}
    ${search ? sql`AND (POSITION(${search} IN LOWER(s.name)) > 0 ${digits ? sql`OR o.number = ${Number(digits)}` : empty})` : empty}`;
  const from = sql`FROM purchase_order o JOIN supplier s ON s.id = o."supplierId" AND s."organizationId" = o."organizationId"`;

  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`SELECT COUNT(*)::int AS total ${from} WHERE ${where}`;
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? sql`DESC` : sql`ASC`;
  const order = sort === "supplier" ? sql`LOWER(s.name) ${direction}, o.number DESC` : sort === "total" ? sql`t.total ${direction}, o.number DESC` : sort === "number" ? sql`o.number ${direction}` : sql`o.number DESC`;

  const rows = await prisma.$queryRaw<ListRow[]>`
    SELECT o.id, o.number, s.name AS supplier, o.status::text AS status, o."expectedDate", o."createdAt",
      t.lines, t.total::text AS total
    ${from}
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS lines, COALESCE(SUM(ROUND(quantity * "unitPrice", 2)), 0) AS total
      FROM purchase_order_item WHERE "purchaseOrderId" = o.id AND "organizationId" = ${organizationId}
    ) t
    WHERE ${where} ORDER BY ${order} LIMIT ${take} OFFSET ${skip}`;

  return {
    orders: rows.map((row) => ({ ...row, expectedDate: row.expectedDate?.toISOString() ?? null, createdAt: row.createdAt.toISOString() })),
    total,
    page,
    pages,
  };
}

/** One order with its lines and history. Null when the organization has no such order. */
export async function getPurchaseOrder({ organizationId, role }: ApiMember, id: string): Promise<PurchaseOrderDetails | null> {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id, organizationId },
    include: {
      supplier: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
      items: { orderBy: { product: { name: "asc" } }, include: { product: { select: { name: true, sku: true, image: true, unit: true } } } },
      receipts: { select: { items: { select: { productId: true, quantity: true, damaged: true } } } },
    },
  });
  if (!order) return null;

  const history = await prisma.auditLog.findMany({
    where: { organizationId, entity: "purchaseOrder", entityId: id, success: true },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
  });
  const delivered = order.receipts.flatMap((receipt) => receipt.items);
  const items = order.items.map(({ productId, product, quantity, unitPrice }) => ({
    productId,
    ...product,
    quantity: quantity.toString(),
    received: delivered.filter((item) => item.productId === productId).reduce((sum, item) => sum.plus(item.quantity).plus(item.damaged), new Prisma.Decimal(0)).toString(),
    price: unitPrice.toString(),
  }));

  const returns = kindsFor(role).includes("purchase")
    ? await prisma.purchaseReturn.findMany({ where: { organizationId, purchaseOrderId: id }, orderBy: { number: "desc" }, select: { id: true, number: true, createdAt: true } })
    : [];
  const { taxRate } = await readDisplaySettings(organizationId);
  return {
    order: {
      id: order.id,
      number: order.number,
      supplier: order.supplier,
      status: order.status,
      expectedDate: order.expectedDate?.toISOString() ?? null,
      note: order.note,
      createdBy: order.createdBy.name,
      createdAt: order.createdAt.toISOString(),
      orderedAt: order.orderedAt?.toISOString() ?? null,
      total: totalOf(items),
      tax: taxOf(totalOf(items), taxRate),
    },
    items: items.map((item) => ({ ...item, total: totalOf([item]) })),
    history: history.map(({ createdAt, user, ...entry }) => ({ ...entry, createdAt: createdAt.toISOString(), user: user.name })),
    returns: returns.map((entry) => ({ ...entry, createdAt: entry.createdAt.toISOString() })),
  };
}

export async function getOrderOptions(member: ApiMember): Promise<PurchaseOrderOptions> {
  const { organizationId } = member;
  const [suppliers, suggested] = await Promise.all([
    prisma.supplier.findMany({
      where: { organizationId, status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        deliveryDays: true,
        products: {
          where: { organizationId, product: { status: "ACTIVE" } },
          orderBy: { product: { name: "asc" } },
          select: { price: true, product: { select: { id: true, name: true, sku: true, unit: true } } },
        },
      },
    }),
    suggestedQuantities(member),
  ]);

  return {
    suppliers: suppliers.map(({ products, ...supplier }) => ({
      ...supplier,
      products: products.map(({ price, product }) => ({ ...product, price: price.toString(), suggested: suggested.get(product.id) ?? null })),
    })),
  };
}

/** Reads the request body without trusting its shape. */
export async function readOrderInput(request: Request): Promise<PurchaseOrderInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines : [];

  return {
    supplierId: text(body?.supplierId),
    expectedDate: text(body?.expectedDate),
    note: text(body?.note),
    lines: lines.map((line) => {
      const { productId, quantity, price } = (line ?? {}) as Record<string, unknown>;
      return { productId: text(productId), quantity: text(quantity), price: text(price) };
    }),
  };
}

/** The active supplier and the unit of every active product they sell. Null when this organization cannot order from them. */
export async function findOrderSupplier(organizationId: string, supplierId: string, db: Prisma.TransactionClient = prisma) {
  const supplier = await db.supplier.findFirst({
    where: { id: supplierId, organizationId, status: "ACTIVE" },
    select: { name: true, products: { where: { organizationId, product: { status: "ACTIVE" } }, select: { productId: true, product: { select: { unit: true } } } } },
  });
  if (!supplier) return null;

  return { name: supplier.name, units: new Map<string, ProductUnit>(supplier.products.map(({ productId, product }) => [productId, product.unit])) };
}

/** "Created purchase order PO-0001 for Karim Traders: 3 products, total 1200.00". */
export const orderSummary = (verb: string, number: number, supplier: string, lines: { quantity: string; price: string }[]) =>
  `${verb} purchase order ${orderCode(number)} for ${supplier}: ${lines.length} ${lines.length === 1 ? "product" : "products"}, total ${totalOf(lines)}`;
