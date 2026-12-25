import { refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { categoryNameError } from "@/lib/product";
import { prisma } from "@/lib/prisma";

/** Renames a category. Its products stay in it. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/categories/[id]">) {
  const { id } = await params;
  const member = await requireProductEditor({ action: "category.rename", entity: "category", entityId: id, summary: "Tried to rename a category" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const body: { name?: unknown } | null = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const problem = categoryNameError(name);
  if (problem) return refuse(problem, 400);

  const [current, taken] = await Promise.all([
    prisma.category.findFirst({ where: { id, organizationId }, select: { name: true } }),
    prisma.category.findFirst({ where: { organizationId, id: { not: id }, name: { equals: name, mode: "insensitive" } }, select: { id: true } }),
  ]);
  if (!current) return refuse("We could not find this category.", 404);
  if (taken) return refuse("You already have a category with this name.", 409);

  try {
    await prisma.$transaction(async (db) => {
      await db.category.update({ where: { id, organizationId }, data: { name } });
      await writeAudit(member, { action: "category.rename", entity: "category", entityId: id, summary: `Renamed category ${current.name} to ${name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a category with this name.", 409);
    console.error("Could not rename category", error);
    return refuse("We could not rename this category. Please try again.", 500);
  }
}
