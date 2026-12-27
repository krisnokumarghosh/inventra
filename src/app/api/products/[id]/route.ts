import { SIGNED_OUT, getApiMember, refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { findProductErrors, isDuplicate, productSelect, readProductInput, toProduct, toProductData } from "@/lib/core/products";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";

const NOT_FOUND = "We could not find this product.";
const HAS_STOCK = "This product already has stock, so its unit, expiry and serial number settings can no longer change.";

/** One product. Roles that can open the audit history also get this product's latest changes. */
export async function GET(_request: Request, { params }: RouteContext<"/api/products/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const { id } = await params;
  const { organizationId, role } = member;
  const row = await prisma.product.findFirst({ where: { id, organizationId }, select: productSelect });
  if (!row) return refuse(NOT_FOUND, 404);

  const history = findMenuItem("audit")?.roles.includes(role)
    ? await prisma.auditLog.findMany({
        where: { organizationId, entity: "product", entityId: id },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
      })
    : null;

  const [variants, units] = await Promise.all([
    prisma.product.findMany({
      where: { organizationId, parentId: id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true, variantLabel: true, sellingPrice: true, status: true },
    }),
    prisma.unitConversion.findMany({ where: { organizationId, productId: id }, orderBy: { factor: "asc" }, select: { id: true, name: true, factor: true } }),
  ]);

  return Response.json({
    product: toProduct(row, role),
    history,
    variants: variants.map((variant) => ({ ...variant, sellingPrice: variant.sellingPrice.toFixed(2) })),
    units: units.map((unit) => ({ ...unit, factor: unit.factor.toString() })),
  });
}

export async function PUT(request: Request, { params }: RouteContext<"/api/products/[id]">) {
  const { id } = await params;
  const member = await requireProductEditor({ action: "product.update", entity: "product", entityId: id, summary: "Tried to edit a product" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const current = await prisma.product.findFirst({ where: { id, organizationId }, select: { sku: true, unit: true, tracksExpiry: true, tracksSerial: true, parentId: true } });
  if (!current) return refuse(NOT_FOUND, 404);

  // Which product it is a variant of never changes.
  const input = { ...(await readProductInput(request)), parentId: current.parentId ?? "" };
  const sku = input.sku || current.sku;
  const errors = await findProductErrors({ ...input, sku }, organizationId, id);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  const changesStockRules = input.unit !== current.unit || input.tracksExpiry !== current.tracksExpiry || input.tracksSerial !== current.tracksSerial;

  try {
    await prisma.$transaction(async (db) => {
      // The update locks the product, so no stock can be added between it and the check.
      await db.product.update({ where: { id, organizationId }, data: { ...toProductData(input), sku } });
      if (changesStockRules && (await db.stockMovement.findFirst({ where: { productId: id }, select: { id: true } }))) throw new Error(HAS_STOCK);
      await writeAudit(member, { action: "product.update", entity: "product", entityId: id, summary: `Edited ${input.name} (${sku})` }, db);
    });
    return Response.json({ success: true, id });
  } catch (error) {
    if (isDuplicate(error)) return refuse("Another product already uses this SKU or barcode.", 409);
    if (error instanceof Error && error.message === HAS_STOCK) return refuse(HAS_STOCK, 409);
    console.error("Could not edit product", error);
    return refuse("We could not save your changes. Please try again.", 500);
  }
}

/** Archives or restores a product. Products are never deleted, because old orders will still need them. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/products/[id]">) {
  const { id } = await params;
  const body: { status?: unknown } | null = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "ACTIVE" && status !== "ARCHIVED") return refuse("Choose active or archived.", 400);

  const archive = status === "ARCHIVED";
  const action = archive ? "product.archive" : "product.restore";
  const member = await requireProductEditor({ action, entity: "product", entityId: id, summary: `Tried to ${archive ? "archive" : "restore"} a product` });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const product = await prisma.product.findFirst({ where: { id, organizationId }, select: { name: true, sku: true } });
  if (!product) return refuse(NOT_FOUND, 404);

  try {
    await prisma.$transaction(async (db) => {
      await db.product.update({ where: { id, organizationId }, data: { status } });
      await writeAudit(member, { action, entity: "product", entityId: id, summary: `${archive ? "Archived" : "Restored"} ${product.name} (${product.sku})` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not change product status", error);
    return refuse("We could not change this product. Please try again.", 500);
  }
}
