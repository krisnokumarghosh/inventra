import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findOrderSupplier, listPurchaseOrders, orderSummary, readOrderInput } from "@/lib/core/purchase-orders";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditPurchaseOrders, purchaseOrderErrors } from "@/lib/purchase-order";
import { todayIn } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("purchase-orders")?.roles.includes(member.role)) return refuse("Your role cannot open purchase orders.", 403);

  return Response.json(await listPurchaseOrders(member, new URL(request.url).searchParams));
}

/** Saves a new order as a draft. */
export async function POST(request: Request) {
  const member = await requireEditor(
    canEditPurchaseOrders,
    { action: "purchaseOrder.create", entity: "purchaseOrder", summary: "Tried to create a purchase order" },
    "Your role cannot change purchase orders.",
  );
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const input = await readOrderInput(request);

  try {
    return await prisma.$transaction(async (db) => {
      // Locked until the end, so two orders never get the same number.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

      const supplier = await findOrderSupplier(organizationId, input.supplierId, db);
      const errors = purchaseOrderErrors({ ...input, supplierId: supplier ? input.supplierId : "" }, supplier?.units ?? new Map(), todayIn(timezone));
      if (!supplier || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

      const last = await db.purchaseOrder.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const { id } = await db.purchaseOrder.create({
        data: {
          organizationId,
          number,
          supplierId: input.supplierId,
          createdById: userId,
          expectedDate: input.expectedDate ? new Date(input.expectedDate) : null,
          note: input.note || null,
        },
        select: { id: true },
      });
      await db.purchaseOrderItem.createMany({
        data: input.lines.map(({ productId, quantity, price }) => ({ organizationId, purchaseOrderId: id, productId, quantity, unitPrice: price })),
      });
      await writeAudit(member, { action: "purchaseOrder.create", entity: "purchaseOrder", entityId: id, summary: orderSummary("Created", number, supplier.name, input.lines) }, db);
      return Response.json({ success: true, id }, { status: 201 });
    });
  } catch (error) {
    console.error("Could not create purchase order", error);
    return refuse("We could not save this order. Please try again.", 500);
  }
}
