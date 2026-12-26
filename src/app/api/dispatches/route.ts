import { listDispatches, listReady } from "@/lib/core/dispatches";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";
import { canDispatch, dispatchCode, lineKey, packErrors, type PackInput } from "@/lib/dispatch";
import { prisma } from "@/lib/prisma";
import { salesCode } from "@/lib/sales-order";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("dispatch")?.roles.includes(member.role)) return refuse("Your role cannot open dispatch.", 403);

  return Response.json(await listDispatches(member, new URL(request.url).searchParams));
}

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

/** Reads the request body without trusting its shape. */
async function readInput(request: Request): Promise<PackInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines.slice(0, 500) : [];

  return {
    orderId: text(body?.orderId),
    note: text(body?.note).slice(0, 500),
    lines: lines.map((line) => {
      const { itemId, stockId, quantity } = (line ?? {}) as Record<string, unknown>;
      return { itemId: text(itemId), stockId: text(stockId), quantity: text(quantity) };
    }),
  };
}

/** Packs held stock. Nothing leaves the warehouse until the dispatch is sent. */
export async function POST(request: Request) {
  const audit = { action: "dispatch.pack", entity: "salesOrder" as const };
  const member = await requireEditor(canDispatch, { ...audit, summary: "Tried to pack an order" }, "Your role cannot pack orders.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const { orderId, note, lines } = await readInput(request);
  const packed = lines.filter(({ quantity }) => quantity);
  if (packed.length === 0) return refuse("Enter what goes into the parcel.", 400);
  if (new Set(packed.map(lineKey)).size !== packed.length) return refuse("Each batch can be listed only once.", 400);

  try {
    const id = await prisma.$transaction(async (db) => {
      // Locked until the end, so the same stock cannot be packed twice.
      await db.$queryRaw`SELECT id FROM sales_order WHERE id = ${orderId} AND "organizationId" = ${organizationId} FOR UPDATE`;
      // Read on this transaction's connection. Waiting for a second one would stall every pack when many run at once.
      const [order] = await listReady(member, orderId, db);
      if (!order) throw new Rejected("This order has nothing left to pack. Refresh the page.");
      const errors = packErrors(packed, order.lines);
      if (Object.keys(errors).length > 0) throw new Rejected(Object.values(errors)[0]);

      // For the number, which counts up in each organization.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const last = await db.dispatch.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const dispatch = await db.dispatch.create({
        data: {
          organizationId,
          number,
          salesOrderId: orderId,
          note: note || null,
          packedById: userId,
          items: { create: packed.map((line) => ({ organizationId, ...line })) },
        },
        select: { id: true },
      });
      await writeAudit(member, { ...audit, entityId: orderId, summary: `Packed ${dispatchCode(number)} for ${salesCode(order.number)}` }, db);
      return dispatch.id;
    });
    return Response.json({ success: true, id }, { status: 201 });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, entityId: orderId, summary: `Could not pack an order: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error("Could not pack order", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
