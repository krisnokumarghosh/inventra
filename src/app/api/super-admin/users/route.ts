import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import type { AccountList } from "@/lib/super-admin/users";

/** Every account, newest first unless sorted. Only the fields listed below ever leave the server. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can open the accounts.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const verified = params.get("verified");
  const contains = { contains: search, mode: "insensitive" } as const;
  const where: Prisma.UserWhereInput = {
    ...(verified === "yes" || verified === "no" ? { emailVerified: verified === "yes" } : {}),
    ...(search ? { OR: [{ name: contains }, { email: contains }] } : {}),
  };

  const sort = params.get("sort");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const first: Prisma.UserOrderByWithRelationInput =
    sort === "name" ? { name: direction } : sort === "email" ? { email: direction } : { createdAt: sort === "joined" ? direction : "desc" };

  const total = await prisma.user.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.user.findMany({
    where,
    orderBy: [first, { id: "asc" }],
    skip,
    take,
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      isSuperAdmin: true,
      disabledAt: true,
      createdAt: true,
      members: {
        orderBy: { createdAt: "asc" },
        select: { role: true, status: true, organization: { select: { id: true, name: true } } },
      },
    },
  });

  const list: AccountList = {
    users: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      verified: row.emailVerified,
      superAdmin: row.isSuperAdmin,
      disabled: row.disabledAt !== null,
      joinedAt: row.createdAt.toISOString(),
      memberships: row.members.map(({ role, status, organization }) => ({
        organizationId: organization.id,
        organization: organization.name,
        role,
        disabled: status === "DISABLED",
      })),
    })),
    total,
    page,
    pages,
  };

  return Response.json(list);
}
