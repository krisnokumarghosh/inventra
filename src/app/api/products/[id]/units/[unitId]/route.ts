import { refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";

/** Removes a pack. Past deliveries are not touched, because they are stored in the product's own unit. */
export async function DELETE(_request: Request, { params }: RouteContext<"/api/products/[id]/units/[unitId]">) {
  const { id, unitId } = await params;
  const member = await requireProductEditor({ action: "product.unit.remove", entity: "product", entityId: id, summary: "Tried to remove a pack" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const pack = await prisma.unitConversion.findFirst({ where: { id: unitId, productId: id, organizationId }, select: { name: true, product: { select: { name: true } } } });
  if (!pack) return refuse("We could not find this pack.", 404);

  try {
    await prisma.$transaction(async (db) => {
      await db.unitConversion.delete({ where: { id: unitId, organizationId } });
      await writeAudit(member, { action: "product.unit.remove", entity: "product", entityId: id, summary: `Removed pack ${pack.name} from ${pack.product.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not remove pack", error);
    return refuse("We could not remove this pack. Please try again.", 500);
  }
}
