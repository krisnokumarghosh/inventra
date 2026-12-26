import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { lockSupplier } from "@/lib/core/payments";
import { prisma } from "@/lib/prisma";
import { canRecordPayments } from "@/lib/payment";

const NOT_FOUND = "We could not find this payment.";
const NOT_ALLOWED = "Your role cannot void supplier payments.";

/** Voids a payment. It stays in the history, marked as voided, and no longer counts as paid. It is never deleted. */
export async function POST(_request: Request, { params }: RouteContext<"/api/payments/[id]/void">) {
  const { id } = await params;
  const member = await requireEditor(canRecordPayments, { action: "payment.void", entity: "payment", entityId: id, summary: "Tried to void a supplier payment" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const payment = await prisma.supplierPayment.findFirst({
    where: { id, organizationId },
    select: { supplierId: true, amount: true, method: true, voidedAt: true, supplier: { select: { name: true } } },
  });
  if (!payment) return refuse(NOT_FOUND, 404);
  if (payment.voidedAt) return refuse("This payment was already voided.", 409);

  try {
    return await prisma.$transaction(async (db) => {
      // Same lock as recording, so a void and a new payment to this supplier are checked one after the other.
      const name = await lockSupplier(db, organizationId, payment.supplierId);
      if (name === null) return refuse(NOT_FOUND, 404);

      const { count } = await db.supplierPayment.updateMany({
        where: { id, organizationId, voidedAt: null },
        data: { voidedAt: new Date(), voidedById: userId },
      });
      if (count === 0) return refuse("This payment was already voided.", 409);

      await writeAudit(
        member,
        { action: "payment.void", entity: "payment", entityId: id, summary: `Voided payment of ${payment.amount.toFixed(2)} to ${name}` },
        db,
      );
      return Response.json({ success: true, id });
    });
  } catch (error) {
    console.error("Could not void supplier payment", error);
    return refuse("We could not void this payment. Please try again.", 500);
  }
}
