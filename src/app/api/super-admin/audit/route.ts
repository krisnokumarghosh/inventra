import type { Prisma } from "@/generated/prisma/client";
import { pageOf } from "@/lib/core/page";
import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { prisma } from "@/lib/prisma";
import type { PlatformAuditList } from "@/lib/super-admin/audit";

/** Read only. What Super Admin accounts have done, in every organization, newest first. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only a Super Admin can open this.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";

  const where: Prisma.AuditLogWhereInput = { user: { isSuperAdmin: true } };
  if (search) {
    where.OR = [
      { summary: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
      { organization: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const total = await prisma.auditLog.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: {
      id: true,
      summary: true,
      success: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
      organization: { select: { name: true } },
    },
  });

  const list: PlatformAuditList = {
    entries: rows.map(({ createdAt, ...row }) => ({ ...row, createdAt: createdAt.toISOString() })),
    total,
    page,
    pages,
  };

  return Response.json(list);
}
