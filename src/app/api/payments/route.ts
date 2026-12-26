import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { ledgerOf, listPayments, lockSupplier, owedOf, readPaymentInput } from "@/lib/core/payments";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { PAYABLE_ORDER_STATUSES, canRecordPayments, centsOf, isPaymentMethod, moneyText, paymentErrors, paymentSummary } from "@/lib/payment";
import { orderCode } from "@/lib/purchase-order";
import { todayIn } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("payments")?.roles.includes(member.role)) return refuse("Your role cannot open supplier payments.", 403);

  return Response.json(await listPayments(member, new URL(request.url).searchParams));
}

/** Records money already paid outside the app. Never more than is owed to the supplier. */
export async function POST(request: Request) {
  const member = await requireEditor(
    canRecordPayments,
    { action: "payment.record", entity: "payment", summary: "Tried to record a supplier payment" },
    "Your role cannot record supplier payments.",
  );
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const input = await readPaymentInput(request);
  const errors = paymentErrors(input, todayIn(timezone));
  if (Object.keys(errors).length > 0 || !isPaymentMethod(input.method)) return refuse("Check the highlighted fields.", 400, errors);

  const method = input.method;
  const amount = centsOf(input.amount) ?? BigInt(0);

  try {
    return await prisma.$transaction(async (db) => {
      // Holds the supplier's row until the end, so two payments cannot both pass the check below.
      const supplierName = await lockSupplier(db, organizationId, input.supplierId);
      if (supplierName === null) return refuse("Check the highlighted fields.", 400, { supplierId: "Choose a supplier from your list." });

      let orderCodeText: string | null = null;
      if (input.purchaseOrderId) {
        const order = await db.purchaseOrder.findFirst({
          where: { id: input.purchaseOrderId, organizationId, supplierId: input.supplierId, status: { in: PAYABLE_ORDER_STATUSES } },
          select: { number: true },
        });
        if (!order) return refuse("Check the highlighted fields.", 400, { purchaseOrderId: "Choose an order from this supplier that has been placed." });
        orderCodeText = orderCode(order.number);
      }

      const owed = owedOf((await ledgerOf(organizationId, db, input.supplierId)).get(input.supplierId));
      if (amount > owed) {
        // The refusal is kept in the audit trail. Nothing else is written in this transaction.
        await writeAudit(
          member,
          { action: "payment.record", entity: "payment", summary: `Tried to pay ${moneyText(amount)} to ${supplierName}, but ${moneyText(owed)} is owed`, success: false },
          db,
        );
        const message = owed > BigInt(0) ? `You can pay at most ${moneyText(owed)} to ${supplierName}.` : `Nothing is owed to ${supplierName}.`;
        return refuse(message, 400, { amount: message });
      }

      const { id } = await db.supplierPayment.create({
        data: {
          organizationId,
          supplierId: input.supplierId,
          purchaseOrderId: orderCodeText ? input.purchaseOrderId : null,
          amount: moneyText(amount),
          method,
          reference: input.reference || null,
          note: input.note || null,
          paidOn: new Date(`${input.paidOn}T00:00:00Z`),
          createdById: userId,
        },
        select: { id: true },
      });
      await writeAudit(
        member,
        { action: "payment.record", entity: "payment", entityId: id, summary: paymentSummary("Recorded", moneyText(amount), supplierName, method, orderCodeText) },
        db,
      );
      return Response.json({ success: true, id }, { status: 201 });
    });
  } catch (error) {
    console.error("Could not record supplier payment", error);
    return refuse("We could not save this payment. Please try again.", 500);
  }
}
