import { Prisma } from "@/generated/prisma/client";
import type { AdjustmentKind, AdjustmentReason, ProductUnit, StockCondition } from "@/generated/prisma/enums";
import { KINDS, adjustmentErrors, conditionLabel } from "@/lib/adjustment";
import { CONDITION_COLUMN, listAdjustments, readAdjustmentInput } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { unitOf } from "@/lib/product";
import { canChangeStock } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("adjustments")?.roles.includes(member.role)) return refuse("Your role cannot open adjustments.", 403);

  return Response.json(await listAdjustments(member, new URL(request.url).searchParams));
}

/** Corrects a count, changes a condition or removes stock. Always adds history, never rewrites it. */
export async function POST(request: Request) {
  const member = await requireEditor(canChangeStock, { action: "stock.adjust", entity: "stock", summary: "Tried to adjust stock" }, "Your role cannot adjust stock.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const input = await readAdjustmentInput(request);
  const invalid = (errors: object) => refuse("Check the highlighted fields.", 400, errors);

  const found = await prisma.stock.findFirst({ where: { id: input.stockId, organizationId }, select: { warehouseId: true, productId: true, batchNumber: true } });
  if (!found) return invalid(adjustmentErrors(input));
  const { warehouseId, productId, batchNumber } = found;

  try {
    const change = await prisma.$transaction(async (db) => {
      // Locked in the same order as when stock is added. Changes to one product's stock wait for each other.
      const [warehouse] = await db.$queryRaw<{ name: string }[]>`
        SELECT name FROM warehouse WHERE id = ${warehouseId} AND "organizationId" = ${organizationId} AND status = 'ACTIVE' FOR SHARE`;
      if (!warehouse) return invalid({ stockId: "This warehouse is archived." });
      const [product] = await db.$queryRaw<{ name: string; unit: ProductUnit; costPrice: string }[]>`
        SELECT name, unit::text, "costPrice"::text FROM product WHERE id = ${productId} AND "organizationId" = ${organizationId} FOR NO KEY UPDATE`;

      const stock = await db.stock.findUniqueOrThrow({ where: { id: input.stockId, organizationId } });
      const amounts = { AVAILABLE: stock.available.toString(), DAMAGED: stock.damaged.toString(), QUARANTINED: stock.quarantined.toString() };
      const from = input.from as StockCondition;
      // Checked before the other rules. It also stops a double click from removing stock twice.
      if (Object.hasOwn(amounts, from) && input.expected !== amounts[from]) return null;

      const errors = adjustmentErrors(input, { unit: product.unit, amounts });
      if (Object.keys(errors).length > 0) return invalid(errors);

      const kind = input.kind as AdjustmentKind;
      const to = kind === "CONDITION" ? (input.to as StockCondition) : null;
      const amount = new Prisma.Decimal(input.quantity);
      const quantity = kind === "COUNT" ? amount.minus(amounts[from]) : kind === "REMOVAL" ? amount.negated() : amount;
      const changes = to ? [{ condition: from, quantity: amount.negated() }, { condition: to, quantity: amount }] : [{ condition: from, quantity }];

      const place = { organizationId, warehouseId, productId, batchNumber, userId };
      const { id } = await db.stockAdjustment.create({
        data: { ...place, kind, reason: input.reason as AdjustmentReason, note: input.note || null, fromCondition: from, toCondition: to, quantity },
        select: { id: true },
      });
      await db.stock.update({
        where: { id: stock.id, organizationId },
        data: Object.fromEntries(changes.map((change) => [CONDITION_COLUMN[change.condition], { increment: change.quantity }])),
      });

      const { _sum: totals } = await db.stock.aggregate({ where: { organizationId, warehouseId, productId }, _sum: { available: true, damaged: true, quarantined: true } });
      await db.stockMovement.createMany({
        data: changes.map((change) => ({
          ...place,
          ...change,
          adjustmentId: id,
          type: "ADJUSTMENT" as const,
          expiryDate: stock.expiryDate,
          balance: totals[CONDITION_COLUMN[change.condition]] ?? 0,
          unitCost: product.costPrice,
        })),
      });

      const what = to ? `${conditionLabel(from)} to ${conditionLabel(to)}` : conditionLabel(from);
      const summary = `${KINDS[kind].done}: ${quantity} ${unitOf(product.unit).note} of ${product.name} in ${warehouse.name}${batchNumber && `, batch ${batchNumber}`} (${what})`;
      await writeAudit(member, { action: "stock.adjust", entity: "stock", entityId: id, summary }, db);
      return Response.json({ success: true }, { status: 201 });
    });
    if (change) return change;

    await writeAudit(member, { action: "stock.adjust", entity: "stock", entityId: input.stockId, summary: "Could not adjust stock: it had changed in the meantime", success: false });
    return refuse("This stock has changed in the meantime. Check the new number and try again.", 409);
  } catch (error) {
    console.error("Could not adjust stock", error);
    return refuse("We could not save this adjustment. Please try again.", 500);
  }
}
