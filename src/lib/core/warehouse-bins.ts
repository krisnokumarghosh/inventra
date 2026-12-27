import type { Prisma } from "@/generated/prisma/client";
import type { WarehouseBins } from "@/lib/bin";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";

/** Null when the organization has no such warehouse. */
export async function getWarehouseBins({ organizationId }: ApiMember, warehouseId: string, params: URLSearchParams): Promise<WarehouseBins | null> {
  const warehouse = await prisma.warehouse.findFirst({ where: { id: warehouseId, organizationId }, select: { id: true, name: true, status: true } });
  if (!warehouse) return null;

  const contains = { contains: params.get("q")?.trim().slice(0, 100), mode: "insensitive" } as const;
  const bin = params.get("bin");
  const where: Prisma.StockWhereInput = {
    organizationId,
    warehouseId,
    // Lines with nothing left are only listed while they still take up a place.
    AND: [{ OR: [...(["available", "reserved", "damaged", "quarantined"] as const).map((column) => ({ [column]: { gt: 0 } })), { binId: { not: null } }] }],
    ...(bin && { binId: bin === "none" ? null : bin }),
    ...(contains.contains && { OR: [{ product: { name: contains } }, { product: { sku: contains } }, { batchNumber: contains }, { bin: { code: contains } }] }),
  };

  const total = await prisma.stock.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const [bins, rows] = await Promise.all([
    prisma.bin.findMany({ where: { organizationId, warehouseId }, orderBy: { code: "asc" }, include: { _count: { select: { stock: true } } } }),
    prisma.stock.findMany({
      where,
      orderBy: [params.get("sort") === "bin" ? { bin: { code: direction } } : { product: { name: direction } }, { batchNumber: "asc" }, { id: "asc" }],
      skip,
      take,
      include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
    }),
  ]);

  return {
    warehouse: { id: warehouse.id, name: warehouse.name, archived: warehouse.status === "ARCHIVED" },
    bins: bins.map(({ id, code, _count }) => ({ id, code, lines: _count.stock })),
    lines: rows.map(({ id, product, batchNumber, binId, available, reserved, damaged, quarantined }) => ({
      id,
      product,
      batchNumber,
      binId,
      available: available.toString(),
      reserved: reserved.toString(),
      damaged: damaged.toString(),
      quarantined: quarantined.toString(),
    })),
    total,
    page,
    pages,
  };
}
