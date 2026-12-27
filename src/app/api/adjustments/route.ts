import { canApproveStock } from "@/lib/adjustment";
import { checkAdjustment, listAdjustments, readAdjustmentInput, saveAdjustment } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canChangeStock } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("adjustments")?.roles.includes(member.role)) return refuse("Your role cannot open adjustments.", 403);

  return Response.json(await listAdjustments(member, new URL(request.url).searchParams));
}

/**
 * Corrects a count, changes a condition or removes stock. Always adds history, never rewrites it.
 * When the organization asks for approval, anyone but an owner or admin only leaves a request.
 */
export async function POST(request: Request) {
  const member = await requireEditor(canChangeStock, { action: "stock.adjust", entity: "stock", summary: "Tried to adjust stock" }, "Your role cannot adjust stock.");
  if (member instanceof Response) return member;

  const { organizationId, userId, role } = member;
  const input = await readAdjustmentInput(request);

  try {
    const change = await prisma.$transaction(async (db) => {
      const checked = await checkAdjustment(db, organizationId, input);
      if (checked === "changed") return null;
      if ("errors" in checked) return refuse("Check the highlighted fields.", 400, checked.errors);

      const { adjustmentApproval } = await db.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { adjustmentApproval: true } });
      if (adjustmentApproval && !canApproveStock(role)) {
        // The product is locked, so a double click cannot leave two of the same request.
        const same = await db.adjustmentRequest.findFirst({ where: { organizationId, requestedById: userId, status: "PENDING", payload: { equals: input } }, select: { id: true } });
        if (same) return refuse("You have already sent this. It is waiting for approval.", 409);
        const { id } = await db.adjustmentRequest.create({ data: { organizationId, requestedById: userId, payload: input, summary: checked.asked }, select: { id: true } });
        await writeAudit(member, { action: "stock.adjust.request", entity: "stock", entityId: id, summary: `Asked to adjust stock. ${checked.asked}` }, db);
        return Response.json({ success: true, pending: true }, { status: 201 });
      }

      const id = await saveAdjustment(db, organizationId, userId, input, checked);
      await writeAudit(member, { action: "stock.adjust", entity: "stock", entityId: id, summary: checked.done }, db);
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
