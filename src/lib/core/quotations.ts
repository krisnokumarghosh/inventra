import { Prisma } from "@/generated/prisma/client";
import type { QuotationStatus } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { totalOf } from "@/lib/purchase-order";
import { QUOTATION_STATUS, isExpired, quotationCode, type QuotationComparison, type QuotationDetails, type QuotationInput, type QuotationList, type QuotationOptions } from "@/lib/quotation";
import { todayIn } from "@/lib/stock";

/** YYYY-MM-DD of a date-only column. */
const dayOf = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;

/** The organization's quotations: searched, filtered, sorted and split into pages. Newest first unless asked otherwise. */
export async function listQuotations({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<QuotationList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const status = params.get("status");
  const wanted = status && Object.hasOwn(QUOTATION_STATUS, status) ? (status as QuotationStatus) : undefined;
  const supplierId = params.get("supplier") ?? "";
  /** "QT-0012" and "12" both find quotation 12. */
  const digits = /^(?:qt-?)?0*(\d{1,9})$/i.exec(search)?.[1];

  const where: Prisma.QuotationWhereInput = {
    organizationId,
    status: wanted,
    supplierId: supplierId || undefined,
    OR: search ? [{ supplier: { name: { contains: search, mode: "insensitive" } } }, ...(digits ? [{ number: Number(digits) }] : [])] : undefined,
  };

  const total = await prisma.quotation.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const sort = params.get("sort");
  const dir = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.QuotationOrderByWithRelationInput[] =
    sort === "supplier"
      ? [{ supplier: { name: dir } }, { number: "desc" }]
      : sort === "validUntil"
        ? [{ validUntil: { sort: dir, nulls: "last" } }, { number: "desc" }]
        : sort === "number"
          ? [{ number: dir }]
          : [{ number: "desc" }];

  const rows = await prisma.quotation.findMany({
    where,
    orderBy,
    skip,
    take,
    select: { id: true, number: true, status: true, validUntil: true, supplier: { select: { name: true } }, _count: { select: { items: true } } },
  });

  const today = todayIn(timezone);
  return {
    quotations: rows.map(({ supplier, validUntil, _count, ...row }) => {
      const day = dayOf(validUntil);
      return { ...row, supplier: supplier.name, validUntil: day, expired: isExpired(day, today), lines: _count.items };
    }),
    total,
    page,
    pages,
  };
}

/** One quotation with its lines and history. Null when the organization has no such quotation. */
export async function getQuotation({ organizationId, timezone }: ApiMember, id: string): Promise<QuotationDetails | null> {
  const quotation = await prisma.quotation.findFirst({
    where: { id, organizationId },
    include: {
      supplier: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
      items: { orderBy: { product: { name: "asc" } }, include: { product: { select: { name: true, sku: true, unit: true } } } },
    },
  });
  if (!quotation) return null;

  const history = await prisma.auditLog.findMany({
    where: { organizationId, entity: "quotation", entityId: id, success: true },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
  });

  const day = dayOf(quotation.validUntil);
  const items = quotation.items.map(({ product, quantity, unitPrice, productId }) => ({
    productId,
    name: product.name,
    sku: product.sku,
    unit: product.unit,
    quantity: quantity.toString(),
    price: unitPrice.toString(),
  }));

  return {
    quotation: {
      id: quotation.id,
      number: quotation.number,
      supplier: quotation.supplier,
      status: quotation.status,
      validUntil: day,
      expired: isExpired(day, todayIn(timezone)),
      note: quotation.note,
      createdBy: quotation.createdBy.name,
      createdAt: quotation.createdAt.toISOString(),
      total: totalOf(items),
    },
    items: items.map((item) => ({ ...item, total: totalOf([item]) })),
    history: history.map(({ createdAt, user, ...entry }) => ({ ...entry, createdAt: createdAt.toISOString(), user: user.name })),
  };
}

export async function getQuotationOptions({ organizationId }: ApiMember): Promise<QuotationOptions> {
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ where: { organizationId }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
    prisma.product.findMany({ where: { organizationId, status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, sku: true, unit: true } }),
  ]);
  return { suppliers, products };
}

/** Every quotation that prices one product, side by side. Null when the organization has no such product. */
export async function getQuotationComparison({ organizationId, timezone }: ApiMember, productId: string): Promise<QuotationComparison | null> {
  const product = await prisma.product.findFirst({ where: { id: productId, organizationId }, select: { id: true, name: true, sku: true, unit: true } });
  if (!product) return null;

  const offers = await prisma.quotationItem.findMany({
    where: { organizationId, productId },
    select: {
      unitPrice: true,
      quotation: { select: { id: true, number: true, status: true, validUntil: true, supplier: { select: { name: true } } } },
    },
  });

  const today = todayIn(timezone);
  const rows = offers
    .map(({ unitPrice, quotation }) => {
      const validUntil = dayOf(quotation.validUntil);
      const expired = isExpired(validUntil, today);
      return {
        id: quotation.id,
        number: quotation.number,
        supplier: quotation.supplier.name,
        status: quotation.status,
        validUntil,
        expired,
        eligible: quotation.status === "OPEN" && !expired,
        unitPrice,
      };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.unitPrice.comparedTo(b.unitPrice) || a.number - b.number);

  return {
    product,
    rows: rows.map(({ unitPrice, ...row }, index) => ({ ...row, cheapest: index === 0 && row.eligible, unitPrice: unitPrice.toString() })),
  };
}

/** Reads the request body without trusting its shape. */
export async function readQuotationInput(request: Request): Promise<QuotationInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines : [];

  return {
    supplierId: text(body?.supplierId),
    validUntil: text(body?.validUntil),
    note: text(body?.note),
    lines: lines.map((line) => {
      const { productId, quantity, price } = (line ?? {}) as Record<string, unknown>;
      return { productId: text(productId), quantity: text(quantity), price: text(price) };
    }),
  };
}

/** The supplier when they are active in this organization. Null otherwise. */
export async function findQuotationSupplier(organizationId: string, supplierId: string, db: Prisma.TransactionClient = prisma) {
  return db.supplier.findFirst({ where: { id: supplierId, organizationId, status: "ACTIVE" }, select: { name: true } });
}

/** The unit of every active product of this organization among the ids given. */
export async function findQuotationUnits(organizationId: string, productIds: string[], db: Prisma.TransactionClient = prisma) {
  const products = await db.product.findMany({ where: { organizationId, status: "ACTIVE", id: { in: productIds } }, select: { id: true, unit: true } });
  return new Map(products.map(({ id, unit }) => [id, unit]));
}

/** "Recorded quotation QT-0001 from Karim Traders: 3 products, total 1200.00". */
export const quotationSummary = (verb: string, number: number, supplier: string, lines: { quantity: string; price: string }[]) =>
  `${verb} quotation ${quotationCode(number)} from ${supplier}: ${lines.length} ${lines.length === 1 ? "product" : "products"}, total ${totalOf(lines)}`;

/** The day as a date-only value for the database. */
export const dayValue = (day: string) => new Date(`${day}T00:00:00Z`);

/** Quotations that are still open and not expired on `today`, for the accept guard. */
export const acceptableOn = (today: string) => ({ OR: [{ validUntil: null }, { validUntil: { gte: dayValue(today) } }] }) satisfies Prisma.QuotationWhereInput;
