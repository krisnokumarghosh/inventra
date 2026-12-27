import type { ApiMember } from "@/lib/core/member";
import { costEvents } from "@/lib/core/valuation";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import {
  AGE_BUCKETS,
  DEFAULT_LEAD_DAYS,
  TAB_INFO,
  ageStock,
  forecastDemand,
  holdingCost,
  movementClass,
  percent,
  roundQuantity,
  stockRisk,
  type Column,
  type ColumnKind,
  type InsightResult,
  type InsightRow,
  type InsightTab,
} from "@/lib/insights";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { unitOf } from "@/lib/product";
import { EXPORT_LIMIT } from "@/lib/report";
import { todayIn } from "@/lib/stock";
import { fifoValue, roundMoney } from "@/lib/valuation";

const DAY = 86_400_000;

type Report = { columns: Column[]; rows: InsightRow[]; sums?: { label: string; key: string; kind: ColumnKind }[]; warning?: string };

const column = (key: string, label: string, kind: ColumnKind = "text"): Column => ({ key, label, kind });
const PRODUCT_COLUMNS = [column("name", "Product"), column("sku", "SKU")];

/** Turns a moment into "how many days before today", by the organization's calendar. */
function ageIn(timeZone: string) {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const today = Date.parse(todayIn(timeZone));
  return (at: number | Date) => Math.max(0, Math.round((today - Date.parse(format.format(at))) / DAY));
}

/** Every product with what is owned of it, what that is worth and how long it has been around. */
async function loadStock({ organizationId, timezone }: ApiMember) {
  const today = new Date(todayIn(timezone));
  const [products, stock, events, firstIn, lastSent] = await Promise.all([
    prisma.product.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true, unit: true, status: true, costPrice: true, minStock: true, maxStock: true, createdAt: true },
    }),
    prisma.stock.findMany({ where: { organizationId }, include: { warehouse: { select: { name: true } } } }),
    costEvents(organizationId),
    prisma.stockMovement.groupBy({ by: ["productId"], where: { organizationId, quantity: { gt: 0 } }, _min: { createdAt: true } }),
    prisma.stockMovement.groupBy({ by: ["productId"], where: { organizationId, type: "DISPATCH", quantity: { lt: 0 } }, _max: { createdAt: true } }),
  ]);

  const age = ageIn(timezone);
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });
  const arrived = new Map(firstIn.map((row) => [row.productId, row._min.createdAt]));
  const sent = new Map(lastSent.map((row) => [row.productId, row._max.createdAt]));
  const held = new Map<string, { onHand: number; sellable: number; inTransit: number; rows: typeof stock }>();
  for (const row of stock) {
    const own = held.get(row.productId) ?? { onHand: 0, sellable: 0, inTransit: 0, rows: [] };
    own.onHand += row.available.plus(row.reserved).plus(row.damaged).plus(row.quarantined).plus(row.inTransit).toNumber();
    if (!row.expiryDate || row.expiryDate >= today) own.sellable += row.available.toNumber();
    own.inTransit += row.inTransit.toNumber();
    own.rows.push(row);
    held.set(row.productId, own);
  }

  const list = products.map((product) => {
    const own = held.get(product.id) ?? { onHand: 0, sellable: 0, inTransit: 0, rows: [] };
    const onHand = roundQuantity(own.onHand);
    const fallback = product.costPrice.toNumber();
    const history = events.get(product.id) ?? [];
    const value = onHand > 0 ? roundMoney(fifoValue(onHand, history, fallback)) : 0;
    const since = arrived.get(product.id);
    const last = sent.get(product.id);
    return {
      ...product,
      ...own,
      onHand,
      sellable: roundQuantity(own.sellable),
      value,
      unitCost: onHand > 0 ? value / onHand : fallback,
      fallback,
      history,
      historyDays: since ? age(since) : 0,
      idleDays: last ? age(last) : since ? age(since) : 0,
      lastSent: last ? dayOf.format(last) : null,
    };
  });

  return { list, age, today };
}

type Item = Awaited<ReturnType<typeof loadStock>>["list"][number];
const base = (product: Item) => ({ id: product.id, name: product.name, sku: product.sku, unit: unitOf(product.unit).note });

/** What was dispatched in the last `days` days, by product, less what customers have since returned from it. */
async function loadDemand({ organizationId }: ApiMember, age: (at: Date) => number, days: number) {
  const movements = await prisma.stockMovement.findMany({
    // Only dispatches and customer returns point at a parcel. A return counts against the day it was sent, so no period goes below 0.
    // Two extra days cover time zones. The exact day is checked below.
    where: { organizationId, type: { in: ["DISPATCH", "RETURN"] }, dispatch: { sentAt: { gte: new Date(Date.now() - (days + 2) * DAY) } } },
    select: { productId: true, quantity: true, dispatch: { select: { sentAt: true } } },
  });

  const demand = new Map<string, { daysAgo: number; quantity: number }[]>();
  for (const { productId, quantity, dispatch } of movements) {
    const daysAgo = age(dispatch!.sentAt!);
    if (daysAgo >= days) continue;
    const list = demand.get(productId) ?? [];
    list.push({ daysAgo, quantity: -quantity.toNumber() });
    demand.set(productId, list);
  }
  return demand;
}

async function movementReport(member: ApiMember, days: number): Promise<Report> {
  const { list, age } = await loadStock(member);
  const demand = await loadDemand(member, age, days);
  const rows = list.flatMap((product) => {
    const sent = roundQuantity((demand.get(product.id) ?? []).reduce((sum, line) => sum + line.quantity, 0));
    if (sent <= 0 && product.onHand <= 0) return [];
    return [{ ...base(product), sent, onHand: product.onHand, sellThrough: percent(sent, sent + product.onHand), speed: movementClass(sent, product.onHand), lastSent: product.lastSent }];
  });
  rows.sort((a, b) => (b.sellThrough ?? 0) - (a.sellThrough ?? 0) || b.sent - a.sent);

  return {
    columns: [...PRODUCT_COLUMNS, column("speed", "Speed"), column("sent", "Sent", "number"), column("onHand", "On hand", "number"), column("sellThrough", "Sell-through", "percent"), column("lastSent", "Last sent", "date")],
    rows,
  };
}

async function deadReport(member: ApiMember, days: number): Promise<Report> {
  const { list } = await loadStock(member);
  const rows = list
    .filter((product) => product.onHand > 0 && product.idleDays >= days)
    .map((product) => ({ ...base(product), idle: product.idleDays, lastSent: product.lastSent, onHand: product.onHand, value: product.value }))
    .sort((a, b) => b.value - a.value);

  return {
    columns: [...PRODUCT_COLUMNS, column("idle", "Days idle", "number"), column("lastSent", "Last sent", "date"), column("onHand", "On hand", "number"), column("value", "Value", "money")],
    rows,
    sums: [{ label: "Value tied up", key: "value", kind: "money" }],
  };
}

async function agingReport(member: ApiMember): Promise<Report> {
  const { list, age } = await loadStock(member);
  const rows = list
    .filter((product) => product.onHand > 0)
    .map((product) => {
      const buckets = ageStock(product.onHand, product.history, age, { unitCost: product.fallback, days: age(product.createdAt) });
      const values = buckets.map((bucket, index) => [`b${index}`, roundMoney(bucket.value)] as const);
      return { ...base(product), onHand: product.onHand, ...Object.fromEntries(values), value: roundMoney(values.reduce((sum, [, value]) => sum + value, 0)) };
    })
    .sort((a, b) => b.value - a.value);
  const buckets = AGE_BUCKETS.map((label, index) => column(`b${index}`, `${label} days`, "money"));

  return {
    columns: [...PRODUCT_COLUMNS, column("onHand", "On hand", "number"), ...buckets, column("value", "Total value", "money")],
    rows,
    sums: [...buckets, column("value", "All stock", "money")].map(({ key, label }) => ({ key, label, kind: "money" as const })),
  };
}

async function forecastReport(member: ApiMember): Promise<Report> {
  const { list, age } = await loadStock(member);
  const demand = await loadDemand(member, age, 90);
  const rows = list
    .filter((product) => product.status === "ACTIVE" && demand.has(product.id))
    .map((product) => {
      const { periods, next30 } = forecastDemand(demand.get(product.id)!, product.historyDays);
      return { ...base(product), older: roundQuantity(periods[2]), previous: roundQuantity(periods[1]), recent: roundQuantity(periods[0]), next30, sellable: product.sellable };
    })
    .sort((a, b) => b.next30 - a.next30);

  return {
    columns: [...PRODUCT_COLUMNS, column("older", "61–90 days ago", "number"), column("previous", "31–60 days ago", "number"), column("recent", "Last 30 days", "number"), column("next30", "Next 30 days (estimate)", "number"), column("sellable", "Sellable now", "number")],
    rows,
  };
}

/** What is still to arrive on placed purchase orders, by product. */
async function loadOnOrder(organizationId: string) {
  const orders = await prisma.purchaseOrder.findMany({
    where: { organizationId, status: { in: ["ORDERED", "PARTIALLY_RECEIVED"] } },
    select: { items: { select: { productId: true, quantity: true } }, receipts: { select: { items: { select: { productId: true, quantity: true, damaged: true } } } } },
  });

  const onOrder = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      const delivered = order.receipts.flatMap((receipt) => receipt.items).reduce((sum, line) => (line.productId === item.productId ? sum + line.quantity.plus(line.damaged).toNumber() : sum), 0);
      onOrder.set(item.productId, (onOrder.get(item.productId) ?? 0) + Math.max(0, item.quantity.toNumber() - delivered));
    }
  }
  return onOrder;
}

async function riskReport(member: ApiMember): Promise<Report> {
  const { organizationId } = member;
  const { list, age } = await loadStock(member);
  const [demand, onOrder, offers] = await Promise.all([
    loadDemand(member, age, 90),
    loadOnOrder(organizationId),
    prisma.supplierProduct.findMany({ where: { organizationId, supplier: { status: "ACTIVE" } }, select: { productId: true, supplier: { select: { deliveryDays: true } } } }),
  ]);
  const lead = new Map<string, number>();
  for (const { productId, supplier } of offers) {
    if (supplier.deliveryDays !== null) lead.set(productId, Math.min(lead.get(productId) ?? Infinity, supplier.deliveryDays));
  }

  const rows = list
    .filter((product) => product.status === "ACTIVE")
    .flatMap((product) => {
      const { next30 } = forecastDemand(demand.get(product.id) ?? [], product.historyDays);
      const incoming = roundQuantity(product.inTransit + (onOrder.get(product.id) ?? 0));
      const leadDays = lead.get(product.id) ?? DEFAULT_LEAD_DAYS;
      const { cover, risk } = stockRisk({
        supply: roundQuantity(product.sellable + incoming),
        next30,
        minStock: product.minStock.toNumber(),
        maxStock: product.maxStock?.toNumber() ?? null,
        leadDays,
      });
      return risk ? [{ ...base(product), risk, sellable: product.sellable, incoming, next30, cover, leadDays }] : [];
    })
    .sort((a, b) => b.risk.localeCompare(a.risk) || (a.cover ?? Infinity) - (b.cover ?? Infinity));

  return {
    columns: [...PRODUCT_COLUMNS, column("risk", "Risk"), column("sellable", "Sellable", "number"), column("incoming", "Incoming", "number"), column("next30", "Demand, next 30 days", "number"), column("cover", "Days of cover", "number"), column("leadDays", "Delivery days", "number")],
    rows,
  };
}

async function expiryReport(member: ApiMember, days: number): Promise<Report> {
  const { list, today } = await loadStock(member);
  const limit = new Date(today.getTime() + days * DAY);
  const rows = list
    .flatMap((product) =>
      product.rows.flatMap((row) => {
        if (!row.expiryDate || row.expiryDate > limit) return [];
        const quantity = roundQuantity(row.available.plus(row.reserved).plus(row.damaged).plus(row.quarantined).plus(row.inTransit).toNumber());
        if (quantity <= 0) return [];
        return [
          {
            ...base(product),
            id: row.id,
            batch: row.batchNumber,
            warehouse: row.warehouse.name,
            expiry: row.expiryDate.toISOString().slice(0, 10),
            status: row.expiryDate < today ? "Expired" : "Near expiry",
            quantity,
            value: roundMoney(quantity * product.unitCost),
          },
        ];
      }),
    )
    .sort((a, b) => a.expiry.localeCompare(b.expiry));

  return {
    columns: [...PRODUCT_COLUMNS, column("batch", "Batch"), column("warehouse", "Warehouse"), column("status", "Status"), column("expiry", "Expiry date", "date"), column("quantity", "Quantity", "number"), column("value", "Value", "money")],
    rows,
    sums: [{ label: "Value expired or near expiry", key: "value", kind: "money" }],
  };
}

async function holdingReport(member: ApiMember): Promise<Report> {
  const [{ list }, organization] = await Promise.all([loadStock(member), prisma.organization.findUniqueOrThrow({ where: { id: member.organizationId }, select: { holdingRate: true } })]);
  const rate = organization.holdingRate.toNumber();
  const rows = list
    .filter((product) => product.onHand > 0)
    .map((product) => ({ ...base(product), onHand: product.onHand, value: product.value, ...holdingCost(product.value, rate) }))
    .sort((a, b) => b.value - a.value);

  return {
    columns: [...PRODUCT_COLUMNS, column("onHand", "On hand", "number"), column("value", "Value", "money"), column("monthly", "Cost per month", "money"), column("yearly", "Cost per year", "money")],
    rows,
    sums: [
      { label: "Stock value", key: "value", kind: "money" },
      { label: "Holding cost per month", key: "monthly", kind: "money" },
      { label: `Holding cost per year at ${rate}%`, key: "yearly", kind: "money" },
    ],
    warning: rate === 0 ? "Your yearly holding rate is 0%, so holding cost shows as 0. An owner or admin can set it in Settings, to cover storage, insurance, spoilage and money tied up." : undefined,
  };
}

async function supplierReport({ organizationId, timezone }: ApiMember, days: number): Promise<Report> {
  const since = new Date(Date.now() - days * DAY);
  const today = new Date(todayIn(timezone));
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });
  const [suppliers, orders, offers, returns] = await Promise.all([
    prisma.supplier.findMany({ where: { organizationId }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
    prisma.purchaseOrder.findMany({
      where: { organizationId, status: { in: ["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"] }, orderedAt: { gte: since } },
      select: {
        supplierId: true,
        status: true,
        expectedDate: true,
        items: { select: { productId: true, quantity: true, unitPrice: true } },
        receipts: { select: { createdAt: true, items: { select: { productId: true, quantity: true, damaged: true } } } },
      },
    }),
    prisma.supplierProduct.findMany({ where: { organizationId }, select: { supplierId: true, productId: true, price: true } }),
    prisma.purchaseReturn.findMany({ where: { organizationId, createdAt: { gte: since } }, select: { purchaseOrder: { select: { supplierId: true } }, items: { select: { quantity: true, unitCost: true } } } }),
  ]);

  const prices = new Map<string, number[]>();
  for (const offer of offers) prices.set(offer.productId, [...(prices.get(offer.productId) ?? []), offer.price.toNumber()]);

  const rows = suppliers.map(({ id, name, status }) => {
    let count = 0;
    let dated = 0;
    let onTime = 0;
    let ordered = 0;
    let filled = 0;
    let delivered = 0;
    let damaged = 0;

    for (const order of orders.filter((order) => order.supplierId === id)) {
      count++;
      const lines = order.receipts.flatMap((receipt) => receipt.items);
      let complete = true;
      let orderValue = 0;
      let filledValue = 0;
      for (const item of order.items) {
        const own = lines.filter((line) => line.productId === item.productId);
        const arrived = own.reduce((sum, line) => sum + line.quantity.plus(line.damaged).toNumber(), 0);
        const price = item.unitPrice.toNumber();
        const quantity = item.quantity.toNumber();
        orderValue += quantity * price;
        filledValue += Math.min(arrived, quantity) * price;
        delivered += arrived * price;
        damaged += own.reduce((sum, line) => sum + line.damaged.toNumber(), 0) * price;
        if (arrived < quantity) complete = false;
      }

      const overdue = order.expectedDate !== null && order.expectedDate < today;
      if (order.status !== "RECEIVED" && !overdue) continue;
      ordered += orderValue;
      filled += filledValue;
      if (!order.expectedDate) continue;
      dated++;
      const last = Math.max(...order.receipts.map((receipt) => receipt.createdAt.getTime()));
      if (complete && Date.parse(dayOf.format(last)) <= order.expectedDate.getTime()) onTime++;
    }

    const compared = offers.flatMap((offer) => {
      const all = prices.get(offer.productId)!;
      const average = all.reduce((sum, price) => sum + price, 0) / all.length;
      return offer.supplierId === id && all.length > 1 && average > 0 ? [offer.price.toNumber() / average - 1] : [];
    });
    const returned = returns
      .filter((entry) => entry.purchaseOrder.supplierId === id)
      .flatMap((entry) => entry.items)
      .reduce((sum, item) => sum + item.quantity.toNumber() * item.unitCost.toNumber(), 0);

    return {
      id,
      name: status === "ARCHIVED" ? `${name} (archived)` : name,
      orders: count,
      onTime: percent(onTime, dated),
      fillRate: percent(filled, ordered),
      price: compared.length ? Math.round((compared.reduce((sum, ratio) => sum + ratio, 0) / compared.length) * 1000) / 10 : null,
      returned: roundMoney(returned),
      damaged: percent(damaged, delivered),
    };
  });

  return {
    columns: [column("name", "Supplier"), column("orders", "Orders", "number"), column("onTime", "On time", "percent"), column("fillRate", "Fill rate", "percent"), column("price", "Price vs average", "percent"), column("returned", "Returned", "money"), column("damaged", "Damaged", "percent")],
    rows,
  };
}

async function activityReport({ organizationId, timezone }: ApiMember, days: number): Promise<Report> {
  const where = { organizationId, createdAt: { gte: new Date(Date.now() - days * DAY) } };
  const counts = await prisma.auditLog.groupBy({ by: ["userId", "success"], where, _count: { _all: true }, _max: { createdAt: true } });
  const users = await prisma.user.findMany({
    where: { id: { in: counts.map((count) => count.userId) } },
    select: { id: true, name: true, email: true, members: { where: { organizationId }, select: { role: true } } },
  });
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });

  const rows = users
    .map((user) => {
      const own = counts.filter((count) => count.userId === user.id);
      const actions = own.reduce((sum, count) => sum + count._count._all, 0);
      const refused = own.reduce((sum, count) => sum + (count.success ? 0 : count._count._all), 0);
      const last = Math.max(...own.map((count) => count._max.createdAt!.getTime()));
      const role = user.members[0]?.role;
      return { id: user.id, name: user.name, email: user.email, role: role ? ROLE_LABELS[role] : "Not a member", actions, refused, last: dayOf.format(last) };
    })
    .sort((a, b) => b.actions - a.actions);

  return {
    columns: [column("name", "Person"), column("email", "Email"), column("role", "Role"), column("actions", "Actions", "number"), column("refused", "Refused", "number"), column("last", "Last action", "date")],
    rows,
    sums: [
      { label: "Actions", key: "actions", kind: "number" },
      { label: "Refused", key: "refused", kind: "number" },
    ],
  };
}

const REPORTS: Record<InsightTab, (member: ApiMember, days: number) => Promise<Report>> = {
  movement: movementReport,
  dead: deadReport,
  aging: agingReport,
  forecast: forecastReport,
  risk: riskReport,
  expiry: expiryReport,
  holding: holdingReport,
  suppliers: supplierReport,
  activity: activityReport,
};

/**
 * One tab for the member's organization, searched, filtered, sorted and paged. With `all`, every row up to the export limit.
 * The caller checks the role first.
 */
export async function getInsight(member: ApiMember, tab: InsightTab, params: URLSearchParams, all = false): Promise<InsightResult> {
  const { days: choices, show: options } = TAB_INFO[tab];
  const days = Number(choices?.find((choice) => choice.value === params.get("days"))?.value ?? choices?.[0].value ?? 0);
  const show = options?.slice(1).find((option) => option.value === params.get("show"))?.value;
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";

  const { columns, rows, sums = [], warning = null } = await REPORTS[tab](member, days);
  const matches = rows.filter(
    (row) =>
      (!show || row.speed === show || row.risk === show || row.status === show) &&
      (!search || [row.name, row.sku, row.email].some((value) => String(value ?? "").toLowerCase().includes(search))),
  );

  const sort = columns.find((entry) => entry.key === params.get("sort"));
  if (sort) {
    const direction = params.get("dir") === "desc" ? -1 : 1;
    const numeric = sort.kind === "number" || sort.kind === "money" || sort.kind === "percent";
    // Empty cells stay last, whichever way it is sorted.
    matches.sort((a, b) => {
      const [left, right] = [a[sort.key], b[sort.key]];
      if (left === null || right === null) return Number(left === null) - Number(right === null);
      return (numeric ? Number(left) - Number(right) : String(left).localeCompare(String(right))) * direction;
    });
  }

  const { page, pages, skip, take } = all ? { page: 1, pages: 1, skip: 0, take: EXPORT_LIMIT } : await pageOf(params.get("page"), matches.length);

  return {
    columns,
    rows: matches.slice(skip, skip + take),
    totals: sums.map(({ label, key, kind }) => ({ label, kind, value: roundMoney(matches.reduce((sum, row) => sum + Number(row[key] ?? 0), 0)) })),
    warning,
    total: matches.length,
    page,
    pages,
  };
}
