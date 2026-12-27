import { refuse, requireProductEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { packFactorError, packNameError, unitOf } from "@/lib/product";
import { prisma } from "@/lib/prisma";

const TAKEN = "This product already has a pack with this name.";

/** Adds a bigger pack, such as a carton of 24. Stock is always kept in the product's own unit. */
export async function POST(request: Request, { params }: RouteContext<"/api/products/[id]/units">) {
  const { id } = await params;
  const member = await requireProductEditor({ action: "product.unit.add", entity: "product", entityId: id, summary: "Tried to add a pack" });
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const product = await prisma.product.findFirst({ where: { id, organizationId }, select: { name: true, unit: true } });
  if (!product) return refuse("We could not find this product.", 404);

  const body: { name?: unknown; factor?: unknown } | null = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const factor = typeof body?.factor === "string" ? body.factor.trim() : "";
  const problem = packNameError(name) ?? packFactorError(factor, product.unit);
  if (problem) return refuse(problem, 400);
  if (await prisma.unitConversion.findFirst({ where: { organizationId, productId: id, name: { equals: name, mode: "insensitive" } }, select: { id: true } })) return refuse(TAKEN, 409);

  try {
    await prisma.$transaction(async (db) => {
      await db.unitConversion.create({ data: { organizationId, productId: id, name, factor } });
      await writeAudit(member, { action: "product.unit.add", entity: "product", entityId: id, summary: `Added pack ${name} = ${factor} ${unitOf(product.unit).note} to ${product.name}` }, db);
    });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return refuse(TAKEN, 409);
    console.error("Could not add pack", error);
    return refuse("We could not add this pack. Please try again.", 500);
  }
}
