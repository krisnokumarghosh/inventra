import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { SERIAL_STATUS, type SerialList } from "@/lib/serial";

/** The serial numbers of one product: searched, filtered and split into pages. */
export async function GET(request: Request, { params }: RouteContext<"/api/products/[id]/serials">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const search = query.get("q")?.trim().slice(0, 100);
  const status = query.get("status") ?? "";
  const where: Prisma.SerialNumberWhereInput = {
    organizationId: member.organizationId,
    productId: id,
    ...(Object.hasOwn(SERIAL_STATUS, status) && { status: status as keyof typeof SERIAL_STATUS }),
    ...(search && { serial: { contains: search, mode: "insensitive" } }),
  };

  const total = await prisma.serialNumber.count({ where });
  const { page, pages, skip, take } = await pageOf(query.get("page"), total);
  const rows = await prisma.serialNumber.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { serial: "asc" }],
    skip,
    take,
    select: { id: true, serial: true, status: true, updatedAt: true, warehouse: { select: { name: true } } },
  });

  return Response.json({
    serials: rows.map(({ warehouse, updatedAt, ...row }) => ({ ...row, warehouse: warehouse.name, updatedAt: updatedAt.toISOString() })),
    total,
    page,
    pages,
  } satisfies SerialList);
}
