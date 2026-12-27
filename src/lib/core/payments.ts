import { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { PAYABLE_ORDER_STATUSES, isPaymentMethod, moneyText, type PaymentInput, type PaymentList, type PaymentOptions, type PaymentRow } from "@/lib/payment";
import { orderCode } from "@/lib/purchase-order";

type Db = Prisma.TransactionClient;

/** A database amount in whole cents. Amounts are already rounded to cents, so nothing is lost. */
const centsOfDecimal = (value: Prisma.Decimal) => BigInt(value.mul(100).toFixed(0));

export type Ledger = { goods: bigint; paid: bigint };

/** What is still owed: goods received and kept, at the order price, minus payments not voided. Below zero is a credit. */
export const owedOf = (entry: Ledger | undefined) => (entry ? entry.goods - entry.paid : BigInt(0));

/**
 * Per supplier: the value of goods received and the total paid (voided payments do not count).
 * Received = quantity received plus damaged, the same as "received" on the order page, at each order line's price.
 * Goods sent back are taken off at the same price. Each order line is rounded to cents before adding up,
 * so sending everything back leaves exactly nothing. Pass `db` inside a transaction.
 */
export async function ledgerOf(organizationId: string, db: Db = prisma, supplierId?: string) {
  const onlySupplier = supplierId ? Prisma.sql`AND po."supplierId" = ${supplierId}` : Prisma.empty;
  const goods = await db.$queryRaw<{ supplierId: string; goods: Prisma.Decimal }[]>`
    SELECT po."supplierId", SUM(ROUND(received.quantity * poi."unitPrice", 2)) AS goods
    FROM (
      SELECT gr."purchaseOrderId", gri."productId", SUM(gri.quantity + gri.damaged) AS quantity
      FROM goods_receipt_item gri
      JOIN goods_receipt gr ON gr.id = gri."receiptId"
      WHERE gri."organizationId" = ${organizationId}
      GROUP BY gr."purchaseOrderId", gri."productId"
    ) received
    JOIN purchase_order po ON po.id = received."purchaseOrderId"
    JOIN purchase_order_item poi ON poi."purchaseOrderId" = received."purchaseOrderId" AND poi."productId" = received."productId"
    WHERE po."organizationId" = ${organizationId} ${onlySupplier}
    GROUP BY po."supplierId"`;

  const returned = await db.$queryRaw<{ supplierId: string; goods: Prisma.Decimal }[]>`
    SELECT po."supplierId", SUM(ROUND(back.quantity * back."unitCost", 2)) AS goods
    FROM (
      SELECT pr."purchaseOrderId", pri."productId", pri."unitCost", SUM(pri.quantity) AS quantity
      FROM purchase_return_item pri
      JOIN purchase_return pr ON pr.id = pri."returnId"
      WHERE pr."organizationId" = ${organizationId}
      GROUP BY pr."purchaseOrderId", pri."productId", pri."unitCost"
    ) back
    JOIN purchase_order po ON po.id = back."purchaseOrderId"
    WHERE po."organizationId" = ${organizationId} ${onlySupplier}
    GROUP BY po."supplierId"`;

  const paid = await db.supplierPayment.groupBy({
    by: ["supplierId"],
    where: { organizationId, voidedAt: null, ...(supplierId ? { supplierId } : {}) },
    _sum: { amount: true },
  });

  const ledger = new Map<string, Ledger>();
  const entry = (id: string) => {
    let found = ledger.get(id);
    if (!found) {
      found = { goods: BigInt(0), paid: BigInt(0) };
      ledger.set(id, found);
    }
    return found;
  };
  for (const row of goods) entry(row.supplierId).goods = centsOfDecimal(row.goods);
  for (const row of returned) entry(row.supplierId).goods -= centsOfDecimal(row.goods);
  for (const row of paid) entry(row.supplierId).paid = centsOfDecimal(row._sum.amount ?? new Prisma.Decimal(0));
  return ledger;
}

/**
 * Locks the supplier's row until the transaction ends, so two payments to one supplier
 * are checked one after the other. Returns the supplier's name, or null when this organization has no such supplier.
 */
export async function lockSupplier(db: Db, organizationId: string, supplierId: string) {
  const rows = await db.$queryRaw<{ name: string }[]>`SELECT name FROM supplier WHERE id = ${supplierId} AND "organizationId" = ${organizationId} FOR UPDATE`;
  return rows[0]?.name ?? null;
}

/** Payments, newest first unless sorted. Searched by supplier, reference or order number, and filtered by supplier and method. */
export async function listPayments({ organizationId }: ApiMember, params: URLSearchParams): Promise<PaymentList> {
  const suppliers = await prisma.supplier.findMany({
    where: { organizationId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, status: true },
  });
  const ledger = await ledgerOf(organizationId);
  const zero: Ledger = { goods: BigInt(0), paid: BigInt(0) };

  let goodsTotal = BigInt(0);
  let paidTotal = BigInt(0);
  for (const entry of ledger.values()) {
    goodsTotal += entry.goods;
    paidTotal += entry.paid;
  }

  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  /** "PO-0012" and "12" both find payments on order 12. */
  const digits = /^(?:po-?)?0*(\d{1,9})$/.exec(search.toLowerCase())?.[1];
  const supplierId = params.get("supplier");
  const method = params.get("method");

  const where: Prisma.SupplierPaymentWhereInput = {
    organizationId,
    ...(supplierId && supplierId !== "all" ? { supplierId } : {}),
    ...(method && isPaymentMethod(method) ? { method } : {}),
    ...(search
      ? {
          OR: [
            { supplier: { name: { contains: search, mode: "insensitive" } } },
            { reference: { contains: search, mode: "insensitive" } },
            ...(digits ? [{ purchaseOrder: { number: Number(digits) } }] : []),
          ],
        }
      : {}),
  };

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const tieBreak: Prisma.SupplierPaymentOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "asc" }];
  const orderBy: Prisma.SupplierPaymentOrderByWithRelationInput[] =
    sort === "supplier"
      ? [{ supplier: { name: direction } }, ...tieBreak]
      : sort === "amount"
        ? [{ amount: direction }, ...tieBreak]
        : sort === "date"
          ? [{ paidOn: direction }, ...tieBreak]
          : [{ paidOn: "desc" }, ...tieBreak];

  const total = await prisma.supplierPayment.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.supplierPayment.findMany({
    where,
    orderBy,
    skip,
    take,
    select: {
      id: true,
      paidOn: true,
      amount: true,
      method: true,
      reference: true,
      voidedAt: true,
      supplier: { select: { id: true, name: true } },
      purchaseOrder: { select: { number: true } },
      createdBy: { select: { name: true } },
    },
  });

  const payments: PaymentRow[] = rows.map((row) => ({
    id: row.id,
    paidOn: row.paidOn.toISOString().slice(0, 10),
    supplier: row.supplier,
    order: row.purchaseOrder ? orderCode(row.purchaseOrder.number) : null,
    method: row.method,
    reference: row.reference,
    amount: row.amount.toFixed(2),
    voided: row.voidedAt !== null,
    voidedAt: row.voidedAt?.toISOString() ?? null,
    recordedBy: row.createdBy.name,
  }));

  return {
    suppliers: suppliers.map(({ id, name, status }) => {
      const entry = ledger.get(id) ?? zero;
      return { supplierId: id, name, status, goods: moneyText(entry.goods), paid: moneyText(entry.paid), owed: moneyText(owedOf(entry)) };
    }),
    totals: { goods: moneyText(goodsTotal), paid: moneyText(paidTotal), owed: moneyText(goodsTotal - paidTotal) },
    payments,
    total,
    page,
    pages,
  };
}

/** Suppliers that are owed money, and their orders that can be paid. */
export async function getPaymentOptions({ organizationId }: ApiMember): Promise<PaymentOptions> {
  const suppliers = await prisma.supplier.findMany({ where: { organizationId }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true } });
  const ledger = await ledgerOf(organizationId);
  const owing = suppliers.map((supplier) => ({ ...supplier, owed: owedOf(ledger.get(supplier.id)) })).filter(({ owed }) => owed > BigInt(0));

  const orders =
    owing.length === 0
      ? []
      : await prisma.purchaseOrder.findMany({
          where: { organizationId, supplierId: { in: owing.map(({ id }) => id) }, status: { in: PAYABLE_ORDER_STATUSES } },
          orderBy: { number: "desc" },
          select: { id: true, number: true, supplierId: true },
        });

  return {
    suppliers: owing.map(({ id, name, owed }) => ({ id, name, owed: moneyText(owed) })),
    orders: orders.map(({ id, number, supplierId }) => ({ id, supplierId, code: orderCode(number) })),
  };
}

/** Reads the request body without trusting its shape. */
export async function readPaymentInput(request: Request): Promise<PaymentInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof PaymentInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  return {
    supplierId: text("supplierId"),
    purchaseOrderId: text("purchaseOrderId"),
    amount: text("amount"),
    method: text("method"),
    reference: text("reference"),
    paidOn: text("paidOn"),
    note: text("note"),
  };
}
