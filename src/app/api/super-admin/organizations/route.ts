import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { pageOf } from "@/lib/core/page";
import { PLANS } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import type { OrganizationList } from "@/lib/super-admin/organizations";

/** Every organization: searched, filtered, sorted and split into pages. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can see organizations.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const contains = { contains: params.get("q")?.trim().slice(0, 100), mode: "insensitive" } as const;
  const status = params.get("status");
  const plan = PLANS.find((item) => item === params.get("plan"));
  const where: Prisma.OrganizationWhereInput = {
    ...((status === "ACTIVE" || status === "SUSPENDED") && { status }),
    ...(plan && { plan }),
    ...(contains.contains && { OR: [{ name: contains }, { email: contains }] }),
  };

  const total = await prisma.organization.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  // Newest first until a column is picked.
  const orderBy: Prisma.OrganizationOrderByWithRelationInput =
    sort === "name" ? { name: direction } : sort === "members" ? { members: { _count: direction } } : { createdAt: sort === "created" ? direction : "desc" };
  const rows = await prisma.organization.findMany({
    where,
    orderBy: [orderBy, { id: "asc" }],
    skip,
    take,
    select: { id: true, name: true, email: true, plan: true, status: true, createdAt: true, _count: { select: { members: true } } },
  });

  const list: OrganizationList = {
    organizations: rows.map(({ _count, createdAt, ...row }) => ({ ...row, members: _count.members, createdAt: createdAt.toISOString() })),
    total,
    page,
    pages,
  };
  return Response.json(list);
}
