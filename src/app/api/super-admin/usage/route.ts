import type { Prisma } from "@/generated/prisma/client";
import { pageOf } from "@/lib/core/page";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { prisma } from "@/lib/prisma";
import { USAGE_COLUMNS, type UsageList } from "@/lib/super-admin/usage";

/** Read only. How much each organization uses, as counts. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only a Super Admin can open this.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const where: Prisma.OrganizationWhereInput = search ? { name: { contains: search, mode: "insensitive" } } : {};

  const column = USAGE_COLUMNS.find(({ key }) => key === params.get("sort"))?.key;
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const orderBy: Prisma.OrganizationOrderByWithRelationInput[] = [column ? { [column]: { _count: direction } } : { name: direction }, { id: "asc" }];

  // The totals are for the whole platform, so the search does not change them.
  const [total, members, products, warehouses, salesOrders, purchaseOrders] = await Promise.all([
    prisma.organization.count({ where }),
    prisma.member.count(),
    prisma.product.count(),
    prisma.warehouse.count(),
    prisma.salesOrder.count(),
    prisma.purchaseOrder.count(),
  ]);
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const rows = await prisma.organization.findMany({
    where,
    orderBy,
    skip,
    take,
    select: {
      id: true,
      name: true,
      plan: true,
      status: true,
      _count: { select: { members: true, products: true, warehouses: true, salesOrders: true, purchaseOrders: true } },
    },
  });

  const list: UsageList = {
    organizations: rows.map(({ _count, ...row }) => ({ ...row, counts: _count })),
    totals: { members, products, warehouses, salesOrders, purchaseOrders },
    total,
    page,
    pages,
  };

  return Response.json(list);
}
