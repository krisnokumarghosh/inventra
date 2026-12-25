import { SIGNED_OUT, getApiMember, refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { categoryNameError, type Category } from "@/lib/product";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const rows = await prisma.category.findMany({
    where: { organizationId: member.organizationId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, parentId: true, _count: { select: { products: true } } },
  });

  return Response.json(rows.map(({ _count, ...row }) => ({ ...row, productCount: _count.products })) satisfies Category[]);
}

export async function POST(request: Request) {
  const member = await requireProductEditor({ action: "category.create", entity: "category", summary: "Tried to add a category" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const body: { name?: unknown; parentId?: unknown } | null = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const parentId = typeof body?.parentId === "string" && body.parentId ? body.parentId : null;
  const problem = categoryNameError(name);
  if (problem) return refuse(problem, 400);

  const [taken, parent] = await Promise.all([
    prisma.category.findFirst({ where: { organizationId, name: { equals: name, mode: "insensitive" } }, select: { id: true } }),
    parentId ? prisma.category.findFirst({ where: { id: parentId, organizationId, parentId: null }, select: { id: true } }) : null,
  ]);
  if (taken) return refuse("You already have a category with this name.", 409);
  if (parentId && !parent) return refuse("Choose one of your main categories.", 400);

  try {
    await prisma.$transaction(async (db) => {
      const category = await db.category.create({ data: { name, parentId, organizationId }, select: { id: true } });
      await writeAudit(member, { action: "category.create", entity: "category", entityId: category.id, summary: `Added category ${name}` }, db);
    });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a category with this name.", 409);
    console.error("Could not add category", error);
    return refuse("We could not add this category. Please try again.", 500);
  }
}
