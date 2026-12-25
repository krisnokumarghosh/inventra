import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";
import { canEditSuppliers, priceError } from "@/lib/supplier";

const NOT_ALLOWED = "Your role cannot change suppliers.";

/** Sets what a supplier charges for a product. The product is added when they did not sell it yet. */
export async function PUT(request: Request, { params }: RouteContext<"/api/suppliers/[id]/products/[productId]">) {
  const { id: supplierId, productId } = await params;
  const member = await requireEditor(canEditSuppliers, { action: "supplier.price", entity: "supplier", entityId: supplierId, summary: "Tried to set a supplier’s price" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const body: { price?: unknown } | null = await request.json().catch(() => null);
  const price = typeof body?.price === "string" ? body.price.trim() : "";
  const problem = priceError(price);
  if (problem) return refuse("Check the highlighted fields.", 400, { price: problem });

  try {
    return await prisma.$transaction(async (db) => {
      // Both are locked, so neither can be archived halfway.
      const [supplier] = await db.$queryRaw<{ name: string; status: string }[]>`
        SELECT name, status::text FROM supplier WHERE id = ${supplierId} AND "organizationId" = ${organizationId} FOR SHARE`;
      if (!supplier) return refuse("We could not find this supplier.", 404);
      if (supplier.status === "ARCHIVED") return refuse("This supplier is archived. Restore it first.", 409);
      const [product] = await db.$queryRaw<{ name: string }[]>`
        SELECT name FROM product WHERE id = ${productId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
      if (!product) return refuse("Check the highlighted fields.", 400, { productId: "This product is not active any more. Choose another one." });

      await db.supplierProduct.upsert({
        where: { supplierId_productId: { supplierId, productId } },
        create: { organizationId, supplierId, productId, price },
        update: { price },
      });
      await writeAudit(member, { action: "supplier.price", entity: "supplier", entityId: supplierId, summary: `Set the price of ${product.name} from ${supplier.name} to ${price}` }, db);
      return Response.json({ success: true });
    });
  } catch (error) {
    console.error("Could not save supplier price", error);
    return refuse("We could not save this price. Please try again.", 500);
  }
}

/** Takes a product off a supplier's list. The product itself stays. */
export async function DELETE(_request: Request, { params }: RouteContext<"/api/suppliers/[id]/products/[productId]">) {
  const { id: supplierId, productId } = await params;
  const member = await requireEditor(
    canEditSuppliers,
    { action: "supplier.product.remove", entity: "supplier", entityId: supplierId, summary: "Tried to remove a product from a supplier" },
    NOT_ALLOWED,
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const row = await prisma.supplierProduct.findFirst({
    where: { supplierId, productId, organizationId },
    select: { id: true, supplier: { select: { name: true } }, product: { select: { name: true } } },
  });
  if (!row) return refuse("This supplier does not have this product any more.", 404);

  try {
    await prisma.$transaction(async (db) => {
      const { count } = await db.supplierProduct.deleteMany({ where: { id: row.id, organizationId } });
      if (count > 0)
        await writeAudit(member, { action: "supplier.product.remove", entity: "supplier", entityId: supplierId, summary: `Removed ${row.product.name} from ${row.supplier.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not remove supplier product", error);
    return refuse("We could not remove this product. Please try again.", 500);
  }
}
