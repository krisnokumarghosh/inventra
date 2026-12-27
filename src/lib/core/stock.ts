import { Prisma } from "@/generated/prisma/client";
import type { ProductUnit } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { dispatchCode } from "@/lib/dispatch";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { receiptCode } from "@/lib/receiving";
import { transferCode } from "@/lib/transfer";
import { EXPIRY_WARNING_DAYS, todayIn, type OpeningInput, type Quantities, type StockCounts, type StockDetails, type StockLevel, type StockList } from "@/lib/stock";

const { sql, empty } = Prisma;

/** Stock can be used up to and including its expiry date. The next day it counts as expired. */
const daysFrom = (today: string, days: number) => new Date(Date.parse(today) + days * 86_400_000);

type ListRow = Quantities & { id: string; name: string; sku: string; image: string | null; unit: ProductUnit; level: StockLevel; expiring: boolean };

/** Every active product with what is in stock, plus archived ones that still have stock. */
export async function listStock({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<StockList> {
  const today = todayIn(timezone);
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase();
  const category = params.get("category");
  const warehouse = params.get("warehouse");
  const level = params.get("level");

  /** One line per product. The level needs the whole organization, the numbers on screen may be for one warehouse. */
  const sums = (inWarehouse: Prisma.Sql) => sql`
    SELECT "productId",
      COALESCE(SUM(available) FILTER (WHERE "expiryDate" IS NULL OR "expiryDate" >= ${today}::date), 0) AS available,
      COALESCE(SUM(available) FILTER (WHERE "expiryDate" < ${today}::date), 0) AS expired,
      SUM(reserved) AS reserved, SUM(damaged) AS damaged, SUM(quarantined) AS quarantined, SUM("inTransit") AS "inTransit",
      BOOL_OR(available > 0 AND "expiryDate" IS NOT NULL AND "expiryDate" BETWEEN ${today}::date AND ${today}::date + ${EXPIRY_WARNING_DAYS}::int) AS expiring
    FROM stock WHERE "organizationId" = ${organizationId} ${inWarehouse} GROUP BY "productId"`;

  const items = sql`
    SELECT p.id, p.name, p.sku, p.barcode, p.image, p.unit::text AS unit, p."categoryId", c."parentId",
      COALESCE(t.expiring, false) AS expiring,
      CASE WHEN COALESCE(t.available, 0) = 0 THEN 'out' WHEN t.available <= p."minStock" THEN 'low' ELSE 'ok' END AS level
    FROM product p
    LEFT JOIN category c ON c.id = p."categoryId"
    LEFT JOIN (${sums(empty)}) t ON t."productId" = p.id
    WHERE p."organizationId" = ${organizationId} AND (p.status = 'ACTIVE' OR t."productId" IS NOT NULL)`;

  const wanted = sql`TRUE
    ${search ? sql`AND (POSITION(${search} IN LOWER(i.name)) > 0 OR POSITION(${search} IN LOWER(i.sku)) > 0 OR POSITION(${search} IN LOWER(COALESCE(i.barcode, ''))) > 0)` : empty}
    ${category ? sql`AND (i."categoryId" = ${category} OR i."parentId" = ${category})` : empty}
    ${warehouse ? sql`AND s."productId" IS NOT NULL` : empty}
    ${level === "in" ? sql`AND i.level <> 'out'` : level === "low" || level === "out" ? sql`AND i.level = ${level}` : level === "expiring" ? sql`AND i.expiring` : empty}`;

  const from = sql`FROM (${items}) i LEFT JOIN (${sums(warehouse ? sql`AND "warehouseId" = ${warehouse}` : empty)}) s ON s."productId" = i.id`;

  const [{ total, ...counts }] = await prisma.$queryRaw<[StockCounts & { total: number }]>`
    SELECT COUNT(*) FILTER (WHERE ${wanted})::int AS total,
      COUNT(*) FILTER (WHERE i.level <> 'out')::int AS "inStock", COUNT(*) FILTER (WHERE i.level = 'low')::int AS low,
      COUNT(*) FILTER (WHERE i.level = 'out')::int AS out, COUNT(*) FILTER (WHERE i.expiring)::int AS expiring
    ${from}`;

  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const direction = params.get("dir") === "desc" ? sql`DESC` : sql`ASC`;
  const order = params.get("sort") === "available" ? sql`COALESCE(s.available, 0)` : sql`LOWER(i.name)`;
  const amount = (column: keyof Quantities) => sql`TRIM_SCALE(COALESCE(s.${Prisma.raw(`"${column}"`)}, 0))::text AS ${Prisma.raw(`"${column}"`)}`;

  const rows = await prisma.$queryRaw<ListRow[]>`
    SELECT i.id, i.name, i.sku, i.image, i.unit, i.level, i.expiring,
      ${Prisma.join((["available", "reserved", "damaged", "quarantined", "inTransit", "expired"] as const).map(amount))}
    ${from} WHERE ${wanted} ORDER BY ${order} ${direction}, i.id LIMIT ${take} OFFSET ${skip}`;

  const places = await prisma.stock.groupBy({
    by: ["productId", "warehouseId"],
    where: {
      organizationId,
      productId: { in: rows.map(({ id }) => id) },
      ...(warehouse && { warehouseId: warehouse }),
      available: { gt: 0 },
      OR: [{ expiryDate: null }, { expiryDate: { gte: new Date(today) } }],
    },
    _sum: { available: true },
  });
  const binned = await prisma.stock.findMany({
    where: { organizationId, productId: { in: rows.map(({ id }) => id) }, binId: { not: null }, ...(warehouse && { warehouseId: warehouse }) },
    orderBy: { bin: { code: "asc" } },
    select: { productId: true, warehouseId: true, bin: { select: { code: true } } },
  });
  const names = await prisma.warehouse.findMany({ where: { organizationId, id: { in: places.map(({ warehouseId }) => warehouseId) } }, orderBy: { name: "asc" }, select: { id: true, name: true } });

  return {
    items: rows.map(({ available, reserved, damaged, quarantined, inTransit, expired, ...row }) => ({
      ...row,
      quantities: { available, reserved, damaged, quarantined, inTransit, expired },
      places: names.flatMap(({ id, name }) =>
        places
          .filter((place) => place.productId === row.id && place.warehouseId === id)
          .map((place) => ({
            name,
            available: String(place._sum.available),
            bins: [...new Set(binned.filter((entry) => entry.productId === row.id && entry.warehouseId === id).map((entry) => entry.bin!.code))],
          })),
      ),
    })),
    total,
    page,
    pages,
    counts,
  };
}

/** One product's stock per warehouse and batch, with its latest movements. Null when the organization has no such product. */
export async function getStockDetails({ organizationId, timezone }: ApiMember, id: string): Promise<StockDetails | null> {
  const product = await prisma.product.findFirst({
    where: { id, organizationId },
    select: { id: true, name: true, sku: true, image: true, unit: true, minStock: true, tracksExpiry: true, status: true },
  });
  if (!product) return null;

  const [stock, movements] = await Promise.all([
    prisma.stock.findMany({
      where: { organizationId, productId: id },
      orderBy: [{ warehouse: { name: "asc" } }, { expiryDate: "asc" }, { batchNumber: "asc" }],
      include: { warehouse: { select: { name: true } }, bin: { select: { code: true } } },
    }),
    prisma.stockMovement.findMany({
      where: { organizationId, productId: id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      include: { warehouse: { select: { name: true } }, user: { select: { name: true } }, receipt: { select: { number: true } }, transfer: { select: { number: true } }, dispatch: { select: { number: true } }, adjustment: { select: { kind: true, reason: true, note: true } } },
    }),
  ]);

  const today = todayIn(timezone);
  const soon = daysFrom(today, EXPIRY_WARNING_DAYS);
  const rows = stock.map((row) => {
    const expired = row.expiryDate !== null && row.expiryDate < new Date(today);
    const none = new Prisma.Decimal(0);
    const { reserved, damaged, quarantined, inTransit } = row;
    return {
      row,
      expired,
      expiring: !expired && row.expiryDate !== null && row.expiryDate <= soon && row.available.gt(0),
      amounts: { available: expired ? none : row.available, expired: expired ? row.available : none, reserved, damaged, quarantined, inTransit },
    };
  });
  const text = (amounts: Record<keyof Quantities, Prisma.Decimal>) => Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, value.toString()])) as Quantities;
  const total = (key: keyof Quantities) => rows.reduce((sum, { amounts }) => sum.plus(amounts[key]), new Prisma.Decimal(0));
  const available = total("available");
  const { minStock, status, ...facts } = product;

  return {
    product: { ...facts, minStock: minStock.toString(), archived: status === "ARCHIVED" },
    level: available.isZero() ? "out" : available.lte(minStock) ? "low" : "ok",
    totals: text({ available, reserved: total("reserved"), damaged: total("damaged"), quarantined: total("quarantined"), inTransit: total("inTransit"), expired: total("expired") }),
    rows: rows.map(({ row, expired, expiring, amounts }) => ({
      id: row.id,
      warehouse: row.warehouse.name,
      bin: row.bin?.code ?? null,
      batchNumber: row.batchNumber,
      expiryDate: row.expiryDate?.toISOString() ?? null,
      expired,
      expiring,
      quantities: text(amounts),
    })),
    movements: movements.map(({ id, type, condition, receipt, transfer, dispatch, adjustment, batchNumber, quantity, balance, createdAt, warehouse, user }) => ({
      id,
      type,
      condition,
      delivery: receipt && receiptCode(receipt.number),
      transfer: transfer && transferCode(transfer.number),
      dispatch: dispatch && dispatchCode(dispatch.number),
      adjustment,
      batchNumber,
      quantity: quantity.toString(),
      balance: balance.toString(),
      createdAt: createdAt.toISOString(),
      warehouse: warehouse.name,
      user: user.name,
    })),
  };
}

export async function readOpeningInput(request: Request): Promise<OpeningInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof OpeningInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  return { productId: text("productId"), warehouseId: text("warehouseId"), quantity: text("quantity"), batchNumber: text("batchNumber").toUpperCase(), expiryDate: text("expiryDate") };
}
