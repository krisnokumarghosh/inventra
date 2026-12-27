import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/lib/stock";
import { averageCost, fifoValue, roundMoney, type CostEvent, type Valuation } from "@/lib/valuation";

/**
 * What came in and went out of the organization per product, oldest first. Rows of one adjustment or
 * transfer are added up, so a changed condition or a move between warehouses counts as nothing.
 */
export async function costEvents(organizationId: string) {
  const movements = await prisma.stockMovement.findMany({
    where: { organizationId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, productId: true, type: true, dispatchId: true, adjustmentId: true, transferId: true, quantity: true, unitCost: true, createdAt: true, transfer: { select: { status: true } } },
  });

  const groups = new Map<string, CostEvent & { productId: string; at: number }>();
  for (const { id, productId, type, dispatchId, adjustmentId, transferId, quantity, unitCost, createdAt, transfer } of movements) {
    // Stock on the road is still owned. What was missing on arrival counts once the transfer is finished.
    if (transferId && transfer?.status !== "RECEIVED") continue;
    const group = transferId ?? adjustmentId;
    const key = group ? `${group}:${productId}` : id;
    const event = groups.get(key);
    if (event) {
      event.quantity += quantity.toNumber();
      event.at = createdAt.getTime();
    } else {
      // A RETURN movement is a customer's return when stock comes in (`dispatchId` is where it left), else goods sent back to a supplier.
      const link = type !== "RETURN" ? { dispatchId } : quantity.gt(0) ? { returnOf: dispatchId } : { atCost: true };
      groups.set(key, { productId, quantity: quantity.toNumber(), unitCost: unitCost.toNumber(), ...link, at: createdAt.getTime() });
    }
  }

  const byProduct = new Map<string, CostEvent[]>();
  for (const event of [...groups.values()].sort((a, b) => a.at - b.at)) {
    const list = byProduct.get(event.productId);
    if (list) list.push(event);
    else byProduct.set(event.productId, [event]);
  }
  return byProduct;
}

export async function getValuation({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<Valuation> {
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const warehouseId = params.get("warehouse");
  const today = new Date(todayIn(timezone));
  const [stock, products, warehouses, events] = await Promise.all([
    prisma.stock.findMany({ where: { organizationId } }),
    prisma.product.findMany({ where: { organizationId }, select: { id: true, name: true, sku: true, unit: true, costPrice: true } }),
    prisma.warehouse.findMany({ where: { organizationId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    costEvents(organizationId),
  ]);

  /** Everything owned in one stock row, and the part of it that cannot be sold. */
  const rows = stock.map((row) => {
    const unsellable = row.damaged.plus(row.quarantined).plus(row.expiryDate && row.expiryDate < today ? row.available : 0);
    const owned = row.available.plus(row.reserved).plus(row.damaged).plus(row.quarantined).plus(row.inTransit);
    return { productId: row.productId, warehouseId: row.warehouseId, owned: owned.toNumber(), unsellable: unsellable.toNumber() };
  });

  const perWarehouse = new Map<string, { fifo: number; wac: number }>();
  let unsellable = 0;
  const items = products.flatMap((product) => {
    if (search && !product.name.toLowerCase().includes(search) && !product.sku.toLowerCase().includes(search)) return [];
    const own = rows.filter((row) => row.productId === product.id);
    const onHand = own.reduce((sum, row) => sum + row.owned, 0);
    if (onHand <= 0) return [];

    const fallback = product.costPrice.toNumber();
    const list = events.get(product.id) ?? [];
    const fifoUnit = fifoValue(onHand, list, fallback) / onHand;
    const wacUnit = averageCost(list, fallback);

    const shown = warehouseId ? own.filter((row) => row.warehouseId === warehouseId) : own;
    const quantity = shown.reduce((sum, row) => sum + row.owned, 0);
    if (quantity <= 0) return [];

    for (const row of shown) {
      const place = perWarehouse.get(row.warehouseId) ?? { fifo: 0, wac: 0 };
      perWarehouse.set(row.warehouseId, { fifo: place.fifo + row.owned * fifoUnit, wac: place.wac + row.owned * wacUnit });
      unsellable += row.unsellable * fifoUnit;
    }

    const { id: productId, name, sku, unit } = product;
    return [{ productId, name, sku, unit, quantity, fifoUnit, fifo: roundMoney(quantity * fifoUnit), wacUnit, wac: roundMoney(quantity * wacUnit) }];
  });

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? -1 : 1;
  items.sort((a, b) => (sort === "fifo" || sort === "wac" ? (a[sort] - b[sort]) * direction : a.name.localeCompare(b.name) * (sort === "product" ? direction : 1)));

  const { page, pages, skip, take } = await pageOf(params.get("page"), items.length);
  const money = (value: number) => roundMoney(value).toFixed(2);

  return {
    items: items.slice(skip, skip + take).map((item) => ({
      ...item,
      quantity: String(Math.round(item.quantity * 1000) / 1000),
      fifoUnit: money(item.fifoUnit),
      fifo: money(item.fifo),
      wacUnit: money(item.wacUnit),
      wac: money(item.wac),
    })),
    totals: {
      fifo: money(items.reduce((sum, item) => sum + item.fifo, 0)),
      wac: money(items.reduce((sum, item) => sum + item.wac, 0)),
      unsellable: money(unsellable),
    },
    warehouses: warehouses.flatMap(({ id, name }) => {
      const place = perWarehouse.get(id);
      return place ? [{ id, name, fifo: money(place.fifo), wac: money(place.wac) }] : [];
    }),
    choices: warehouses,
    total: items.length,
    page,
    pages,
  };
}
