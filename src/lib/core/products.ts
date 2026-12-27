import type { MemberRole, ProductUnit } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";
import { canSeeCost, productErrors, productImage, type Product, type ProductErrors, type ProductInput } from "@/lib/product";
import { prisma } from "@/lib/prisma";

export const productSelect = {
  id: true,
  name: true,
  sku: true,
  barcode: true,
  description: true,
  image: true,
  unit: true,
  costPrice: true,
  sellingPrice: true,
  minStock: true,
  maxStock: true,
  tracksExpiry: true,
  tracksSerial: true,
  variantLabel: true,
  parent: { select: { id: true, name: true } },
  status: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, parent: { select: { name: true } } } },
} satisfies Prisma.ProductSelect;

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

/** What the API sends. The cost price is left out for roles that may not see it. */
export const toProduct = (row: ProductRow, role: MemberRole): Product => ({
  ...row,
  costPrice: canSeeCost(role) ? row.costPrice.toFixed(2) : null,
  sellingPrice: row.sellingPrice.toFixed(2),
  minStock: row.minStock.toString(),
  maxStock: row.maxStock?.toString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export async function readProductInput(request: Request): Promise<ProductInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof ProductInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");

  return {
    name: text("name"),
    sku: text("sku").toUpperCase(),
    barcode: text("barcode"),
    description: text("description"),
    image: text("image"),
    categoryId: text("categoryId"),
    unit: text("unit"),
    costPrice: text("costPrice"),
    sellingPrice: text("sellingPrice"),
    minStock: text("minStock"),
    maxStock: text("maxStock"),
    tracksExpiry: body?.tracksExpiry === true,
    tracksSerial: body?.tracksSerial === true,
    parentId: text("parentId"),
    variantLabel: text("variantLabel"),
  };
}

/** The list's search and filters, also used by the CSV export. */
export function productWhere(params: URLSearchParams, organizationId: string): Prisma.ProductWhereInput {
  const search = params.get("q")?.trim().slice(0, 100);
  const category = params.get("category");
  const status = params.get("status");
  const contains = { contains: search, mode: "insensitive" } as const;

  return {
    organizationId,
    ...(status !== "all" && { status: status === "archived" ? "ARCHIVED" : "ACTIVE" }),
    AND: [
      search ? { OR: [{ name: contains }, { sku: contains }, { barcode: contains }] } : {},
      // A main category also shows what is in its subcategories.
      category ? { OR: [{ categoryId: category }, { category: { parentId: category } }] } : {},
    ],
  };
}

/** The shared rules, plus the ones only the database can answer. */
export async function findProductErrors(input: ProductInput, organizationId: string, productId?: string): Promise<ProductErrors> {
  const errors = productErrors(input);
  const others = { organizationId, id: { not: productId } };
  const [sku, barcode, category] = await Promise.all([
    input.sku ? prisma.product.findFirst({ where: { ...others, sku: input.sku }, select: { name: true } }) : null,
    input.barcode ? prisma.product.findFirst({ where: { ...others, barcode: input.barcode }, select: { name: true } }) : null,
    input.categoryId ? prisma.category.findFirst({ where: { id: input.categoryId, organizationId }, select: { id: true } }) : null,
  ]);

  if (input.parentId) {
    // Variants go one level deep, and a new one needs an active parent.
    const [parent, twin] = await Promise.all([
      prisma.product.findFirst({ where: { id: input.parentId, organizationId, parentId: null, ...(!productId && { status: "ACTIVE" }) }, select: { id: true } }),
      prisma.product.findFirst({ where: { ...others, parentId: input.parentId, variantLabel: { equals: input.variantLabel, mode: "insensitive" } }, select: { id: true } }),
    ]);
    if (!parent) errors.variantLabel = "The product this is a variant of cannot take variants any more.";
    else if (twin) errors.variantLabel = "This product already has a variant with this label.";
  }
  if (sku) errors.sku = `“${sku.name}” already uses this SKU.`;
  if (barcode) errors.barcode = `“${barcode.name}” already uses this barcode.`;
  if (input.categoryId && !category) errors.categoryId = "This category no longer exists. Choose another one.";

  return errors;
}

export const toProductData = (input: ProductInput) => ({
  name: input.name,
  barcode: input.barcode || null,
  description: input.description || null,
  image: productImage(input.image),
  categoryId: input.categoryId || null,
  unit: input.unit as ProductUnit,
  costPrice: input.costPrice,
  sellingPrice: input.sellingPrice,
  minStock: input.minStock || "0",
  maxStock: input.maxStock || null,
  tracksExpiry: input.tracksExpiry,
  tracksSerial: input.tracksSerial,
  variantLabel: input.parentId ? input.variantLabel : null,
});

const skuPrefix = (name: string) => `${name.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase() || "ITM"}-`;

/** The next free SKU for this name, given the ones in use: "Honey jar" becomes HON-0001, then HON-0002. */
export function skuAfter(name: string, used: Iterable<string>) {
  const prefix = skuPrefix(name);
  let highest = 0;
  for (const sku of used) {
    const end = sku.startsWith(prefix) ? sku.slice(prefix.length) : "";
    if (/^\d{1,6}$/.test(end)) highest = Math.max(highest, Number(end));
  }
  return `${prefix}${String(highest + 1).padStart(4, "0")}`;
}

export async function nextSku(name: string, organizationId: string) {
  const used = await prisma.product.findMany({ where: { organizationId, sku: { startsWith: skuPrefix(name) } }, select: { sku: true } });
  return skuAfter(name, used.map(({ sku }) => sku));
}

export const isDuplicate = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
