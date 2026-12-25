import type { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT, getApiMember, refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { findProductErrors, isDuplicate, nextSku, productSelect, readProductInput, toProduct, toProductData } from "@/lib/core/products";
import { pageOf } from "@/lib/list";
import type { ProductList } from "@/lib/product";
import { prisma } from "@/lib/prisma";

/** The organization's products: searched, filtered, sorted and split into pages. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const params = new URL(request.url).searchParams;
  const search = params.get("q")?.trim().slice(0, 100);
  const category = params.get("category");
  const status = params.get("status");
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const contains = { contains: search, mode: "insensitive" } as const;

  const where: Prisma.ProductWhereInput = {
    organizationId: member.organizationId,
    ...(status !== "all" && { status: status === "archived" ? "ARCHIVED" : "ACTIVE" }),
    AND: [
      search ? { OR: [{ name: contains }, { sku: contains }, { barcode: contains }] } : {},
      // A main category also shows what is in its subcategories.
      category ? { OR: [{ categoryId: category }, { category: { parentId: category } }] } : {},
    ],
  };
  const orders: Record<string, Prisma.ProductOrderByWithRelationInput> = {
    name: { name: direction },
    price: { sellingPrice: direction },
  };
  const orderBy = orders[params.get("sort") ?? ""] ?? { createdAt: "desc" };

  const total = await prisma.product.count({ where });
  const { page, pages, skip, take } = pageOf(params.get("page"), total);
  const rows = await prisma.product.findMany({
    where,
    select: productSelect,
    orderBy: [orderBy, { id: "asc" }],
    skip,
    take,
  });

  return Response.json({ products: rows.map((row) => toProduct(row, member.role)), total, page, pages } satisfies ProductList);
}

export async function POST(request: Request) {
  const member = await requireProductEditor({ action: "product.create", entity: "product", summary: "Tried to add a product" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const input = await readProductInput(request);
  const errors = await findProductErrors(input, organizationId);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  // Two people can be given the same automatic SKU at the same moment, so try again with the next one.
  for (let attempt = 1; ; attempt++) {
    try {
      const sku = input.sku || (await nextSku(input.name, organizationId));
      const product = await prisma.$transaction(async (db) => {
        const created = await db.product.create({ data: { ...toProductData(input), sku, organizationId }, select: { id: true } });
        await writeAudit(member, { action: "product.create", entity: "product", entityId: created.id, summary: `Added ${input.name} (${sku})` }, db);
        return created;
      });
      return Response.json({ success: true, id: product.id }, { status: 201 });
    } catch (error) {
      if (isDuplicate(error) && !input.sku && attempt < 3) continue;
      if (isDuplicate(error)) return refuse("Another product already uses this SKU or barcode.", 409);
      console.error("Could not add product", error);
      return refuse("We could not add this product. Please try again.", 500);
    }
  }
}
