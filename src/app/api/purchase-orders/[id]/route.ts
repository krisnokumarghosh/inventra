import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findOrderSupplier, getPurchaseOrder, orderSummary, readOrderInput } from "@/lib/core/purchase-orders";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { NEXT_STATUS, canEditPurchaseOrders, orderCode, purchaseOrderErrors } from "@/lib/purchase-order";
import { todayIn } from "@/lib/stock";

const NOT_FOUND = "We could not find this order.";
const NOT_ALLOWED = "Your role cannot change purchase orders.";
const MOVED_ON = "This order has changed. Refresh the page and look again.";

export async function GET(_request: Request, { params }: RouteContext<"/api/purchase-orders/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("purchase-orders")?.roles.includes(member.role)) return refuse("Your role cannot open purchase orders.", 403);

  const details = await getPurchaseOrder(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Changes a draft. The supplier stays, and an order that was placed cannot be edited. */
export async function PUT(request: Request, { params }: RouteContext<"/api/purchase-orders/[id]">) {
  const { id } = await params;
  const member = await requireEditor(canEditPurchaseOrders, { action: "purchaseOrder.update", entity: "purchaseOrder", entityId: id, summary: "Tried to edit a purchase order" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId, timezone } = member;
  const order = await prisma.purchaseOrder.findFirst({ where: { id, organizationId }, select: { number: true, supplierId: true } });
  if (!order) return refuse(NOT_FOUND, 404);
  const input = { ...(await readOrderInput(request)), supplierId: order.supplierId };

  try {
    return await prisma.$transaction(async (db) => {
      // Takes the lock first: the order cannot be placed or cancelled while its lines are being replaced.
      const { count } = await db.purchaseOrder.updateMany({
        where: { id, organizationId, status: "DRAFT" },
        data: { expectedDate: input.expectedDate && !Number.isNaN(Date.parse(input.expectedDate)) ? new Date(input.expectedDate) : null, note: input.note.slice(0, 500) || null },
      });
      if (count === 0) return refuse(MOVED_ON, 409);

      const supplier = await findOrderSupplier(organizationId, order.supplierId, db);
      if (!supplier) throw new Rejected(refuse("This supplier is archived. Restore them to change the order.", 409));
      const errors = purchaseOrderErrors(input, supplier.units, todayIn(timezone));
      // Thrown, so the change made to lock the order is undone.
      if (Object.keys(errors).length > 0) throw new Rejected(refuse("Check the highlighted fields.", 400, errors));

      await db.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id, organizationId } });
      await db.purchaseOrderItem.createMany({
        data: input.lines.map(({ productId, quantity, price }) => ({ organizationId, purchaseOrderId: id, productId, quantity, unitPrice: price })),
      });
      await writeAudit(member, { action: "purchaseOrder.update", entity: "purchaseOrder", entityId: id, summary: orderSummary("Edited", order.number, supplier.name, input.lines) }, db);
      return Response.json({ success: true, id });
    });
  } catch (error) {
    if (error instanceof Rejected) return error.response;
    console.error("Could not edit purchase order", error);
    return refuse("We could not save your changes. Please try again.", 500);
  }
}

class Rejected extends Error {
  constructor(readonly response: Response) {
    super("Rejected");
  }
}

/** Places, cancels, or closes a partly received order. None of these can be taken back. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/purchase-orders/[id]">) {
  const { id } = await params;
  const body: { status?: unknown } | null = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "ORDERED" && status !== "CANCELLED" && status !== "RECEIVED") return refuse("Choose ordered, cancelled or closed.", 400);

  const place = status === "ORDERED";
  const [action, verb, done] = {
    ORDERED: ["purchaseOrder.order", "place", "Placed"],
    CANCELLED: ["purchaseOrder.cancel", "cancel", "Cancelled"],
    RECEIVED: ["purchaseOrder.close", "close", "Closed"],
  }[status];
  const member = await requireEditor(
    canEditPurchaseOrders,
    { action, entity: "purchaseOrder", entityId: id, summary: `Tried to ${verb} a purchase order` },
    NOT_ALLOWED,
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const order = await prisma.purchaseOrder.findFirst({
    where: { id, organizationId },
    select: { number: true, status: true, supplier: { select: { name: true, status: true } }, items: { select: { product: { select: { status: true } } } } },
  });
  if (!order) return refuse(NOT_FOUND, 404);
  if (!NEXT_STATUS[order.status].includes(status)) return refuse(MOVED_ON, 409);
  if (place && order.supplier.status !== "ACTIVE") return refuse("This supplier is archived. Restore them to place the order.", 409);
  if (place && order.items.some(({ product }) => product.status !== "ACTIVE")) return refuse("A product on this order is archived. Remove it first.", 409);

  try {
    return await prisma.$transaction(async (db) => {
      // Only from the status just checked, so two people cannot both change it.
      const { count } = await db.purchaseOrder.updateMany({ where: { id, organizationId, status: order.status }, data: { status, ...(place && { orderedAt: new Date() }) } });
      if (count === 0) return refuse(MOVED_ON, 409);
      const summary = `${done} purchase order ${orderCode(order.number)} for ${order.supplier.name}${status === "RECEIVED" ? " before everything arrived" : ""}`;
      await writeAudit(member, { action, entity: "purchaseOrder", entityId: id, summary }, db);
      return Response.json({ success: true, id });
    });
  } catch (error) {
    console.error("Could not change purchase order status", error);
    return refuse("We could not change this order. Please try again.", 500);
  }
}
