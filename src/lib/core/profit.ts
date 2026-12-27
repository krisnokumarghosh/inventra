import type { ApiMember } from "@/lib/core/member";
import { costEvents } from "@/lib/core/valuation";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { periodDays, type ProfitReport } from "@/lib/profit";
import { todayIn } from "@/lib/stock";
import { dispatchCosts, roundMoney } from "@/lib/valuation";

export async function getProfit({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<ProfitReport> {
  const search = params.get("q")?.trim().slice(0, 100).toLowerCase() ?? "";
  const method = params.get("method") === "wac" ? "wac" : "fifo";
  const [from, to] = periodDays(params.get("period"), todayIn(timezone));
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" });

  const [lines, products, events, returns] = await Promise.all([
    prisma.dispatchItem.findMany({
      where: { organizationId, dispatch: { status: "SENT" } },
      select: { dispatchId: true, quantity: true, item: { select: { productId: true, unitPrice: true } }, dispatch: { select: { sentAt: true } } },
    }),
    prisma.product.findMany({ where: { organizationId }, select: { id: true, name: true, sku: true, unit: true, costPrice: true } }),
    costEvents(organizationId),
    // Goods customers sent back. Each row names the dispatch they had left with.
    prisma.stockMovement.findMany({
      where: { organizationId, type: "RETURN", quantity: { gt: 0 } },
      select: { productId: true, dispatchId: true, quantity: true, createdAt: true },
    }),
  ]);

  const isInPeriod = (date: Date | null) => {
    const day = date ? dayOf.format(date) : "";
    return day >= from && day <= to;
  };
  const inPeriod = lines.filter(({ dispatch }) => isInPeriod(dispatch.sentAt));
  const returned = returns.filter(({ createdAt }) => isInPeriod(createdAt));

  const all = products.flatMap((product) => {
    if (search && !product.name.toLowerCase().includes(search) && !product.sku.toLowerCase().includes(search)) return [];
    const sold = inPeriod.filter(({ item }) => item.productId === product.id);
    const back = returned.filter((row) => row.productId === product.id);
    if (sold.length === 0 && back.length === 0) return [];

    const costs = dispatchCosts(events.get(product.id) ?? [], product.costPrice.toNumber());
    const sent = [...new Set(sold.map(({ dispatchId }) => dispatchId))];
    // A return takes its sale and its cost back out, at the price and the cost of the dispatch it came from.
    const reversed = back.map(({ dispatchId, quantity }) => {
      const out = lines.filter((line) => line.dispatchId === dispatchId && line.item.productId === product.id);
      const total = out.reduce((sum, line) => sum + line.quantity.toNumber(), 0);
      return { dispatchId: dispatchId ?? "", quantity: quantity.toNumber(), share: total > 0 ? quantity.toNumber() / total : 0, unitPrice: out[0]?.item.unitPrice.toNumber() ?? 0 };
    });
    const costOf = (way: "fifo" | "wac") =>
      roundMoney(sent.reduce((sum, id) => sum + (costs.get(id)?.[way] ?? 0), 0) - reversed.reduce((sum, row) => sum + (costs.get(row.dispatchId)?.[way] ?? 0) * row.share, 0));
    const quantity = sold.reduce((sum, line) => sum + line.quantity.toNumber(), 0) - reversed.reduce((sum, row) => sum + row.quantity, 0);
    const sales = roundMoney(sold.reduce((sum, line) => sum + line.quantity.toNumber() * line.item.unitPrice.toNumber(), 0) - reversed.reduce((sum, row) => sum + row.quantity * row.unitPrice, 0));

    const { id: productId, name, sku, unit } = product;
    return [{ productId, name, sku, unit, quantity, sales, fifo: costOf("fifo"), wac: costOf("wac") }];
  });

  const money = (value: number) => roundMoney(value).toFixed(2);
  /** Sales, cost, what is left, and that as a part of sales. */
  const figures = (sales: number, cost: number) => ({
    sales: money(sales),
    cost: money(cost),
    profit: money(sales - cost),
    margin: sales > 0 ? (((sales - cost) / sales) * 100).toFixed(1) : null,
  });

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? -1 : 1;
  all.sort((a, b) =>
    sort === "sales" ? (a.sales - b.sales) * direction : sort === "profit" ? (a.sales - a[method] - (b.sales - b[method])) * direction : a.name.localeCompare(b.name) * (sort === "product" ? direction : 1),
  );

  const sum = (key: "sales" | "fifo" | "wac") => all.reduce((total, item) => total + item[key], 0);
  const totals = figures(sum("sales"), sum(method));
  const { cost, profit } = figures(sum("sales"), sum(method === "fifo" ? "wac" : "fifo"));
  const { page, pages, skip, take } = await pageOf(params.get("page"), all.length);

  return {
    items: all.slice(skip, skip + take).map(({ productId, name, sku, unit, quantity, sales, ...costs }) => ({
      productId,
      name,
      sku,
      unit,
      quantity: String(Math.round(quantity * 1000) / 1000),
      ...figures(sales, costs[method]),
    })),
    totals,
    other: { cost, profit },
    total: all.length,
    page,
    pages,
  };
}
