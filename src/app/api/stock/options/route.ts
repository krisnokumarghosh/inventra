import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";
import type { StockOptions } from "@/lib/stock";

/** Active products and warehouses, for the stock filters and the opening stock form. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const where = { organizationId: member.organizationId, status: "ACTIVE" } as const;
  const [products, warehouses] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { name: "asc" }, select: { id: true, name: true, sku: true, unit: true, tracksExpiry: true } }),
    prisma.warehouse.findMany({ where, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return Response.json({ products, warehouses } satisfies StockOptions);
}
