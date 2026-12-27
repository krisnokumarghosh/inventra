import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import type { FailedLoginList } from "@/lib/super-admin/security";

/** Read only. Refused sign-ins, newest first. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can open this.", 403) : refuse(SIGNED_OUT, 401);
  }

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const where = search ? { OR: [{ email: { contains: search, mode: "insensitive" as const } }, { ip: { contains: search } }] } : {};

  const [total, lastDay] = await Promise.all([prisma.failedLogin.count({ where }), prisma.failedLogin.count({ where: { createdAt: { gte: new Date(Date.now() - 86_400_000) } } })]);
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const rows = await prisma.failedLogin.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take });

  const list: FailedLoginList = { attempts: rows.map(({ createdAt, ...row }) => ({ ...row, at: createdAt.toISOString() })), lastDay, total, page, pages };
  return Response.json(list);
}
