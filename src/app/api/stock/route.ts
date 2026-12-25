import { Prisma } from "@/generated/prisma/client";
import type { ProductUnit } from "@/generated/prisma/enums";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { listStock, readOpeningInput } from "@/lib/core/stock";
import { unitOf } from "@/lib/product";
import { prisma } from "@/lib/prisma";
import { canChangeStock, openingErrors, type OpeningErrors } from "@/lib/stock";

const ALREADY_ENTERED = "This stock was already entered, so it was not added again.";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  return Response.json(await listStock(member, new URL(request.url).searchParams));
}

/** Enters what is already on the shelf. It can be done once per product, batch and warehouse, so a double click cannot double the stock. */
export async function POST(request: Request) {
  const member = await requireEditor(canChangeStock, { action: "stock.opening", entity: "stock", summary: "Tried to add opening stock" }, "Your role can view stock, but not add it.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const input = await readOpeningInput(request);
  const { productId, warehouseId, quantity } = input;
  const invalid = (errors: OpeningErrors) => refuse("Check the highlighted fields.", 400, errors);

  try {
    return await prisma.$transaction(async (db) => {
      // Both stay locked until the end. The warehouse cannot be archived, and changes to one product's stock wait for each other.
      const [warehouse] = await db.$queryRaw<{ name: string }[]>`
        SELECT name FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
      const [product] = await db.$queryRaw<{ name: string; unit: ProductUnit; tracksExpiry: boolean; costPrice: string }[]>`
        SELECT name, unit::text, "tracksExpiry", "costPrice"::text FROM product WHERE id = ${productId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR NO KEY UPDATE`;

      const errors = openingErrors({ ...input, warehouseId: warehouse ? warehouseId : "" }, product);
      if (Object.keys(errors).length > 0) return invalid(errors);

      const batchNumber = product.tracksExpiry ? input.batchNumber : "";
      const expiryDate = product.tracksExpiry ? new Date(input.expiryDate) : null;
      const existing = await db.stock.findMany({ where: { organizationId, productId, OR: [{ warehouseId }, { batchNumber }] }, select: { warehouseId: true, batchNumber: true, expiryDate: true, available: true } });
      const sameBatch = existing.filter((row) => row.batchNumber === batchNumber);
      if (sameBatch.some((row) => row.warehouseId === warehouseId)) return refuse(ALREADY_ENTERED, 409);
      if (sameBatch.some((row) => row.expiryDate?.getTime() !== expiryDate?.getTime())) return invalid({ expiryDate: "This batch already has another expiry date." });

      const place = { organizationId, warehouseId, productId, batchNumber, expiryDate };
      const balance = existing.filter((row) => row.warehouseId === warehouseId).reduce((sum, row) => row.available.plus(sum), new Prisma.Decimal(quantity));
      const { id } = await db.stock.create({ data: { ...place, available: quantity }, select: { id: true } });
      await db.stockMovement.create({ data: { ...place, userId, type: "OPENING", quantity, balance, unitCost: product.costPrice } });
      const summary = `Added opening stock: ${quantity} ${unitOf(product.unit).note} of ${product.name} in ${warehouse.name}${batchNumber && `, batch ${batchNumber}`}`;
      await writeAudit(member, { action: "stock.opening", entity: "stock", entityId: id, summary }, db);
      return Response.json({ success: true }, { status: 201 });
    });
  } catch (error) {
    if (isDuplicate(error)) return refuse(ALREADY_ENTERED, 409);
    console.error("Could not add opening stock", error);
    return refuse("We could not add this stock. Please try again.", 500);
  }
}
