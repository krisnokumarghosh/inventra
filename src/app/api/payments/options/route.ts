import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getPaymentOptions } from "@/lib/core/payments";
import { canRecordPayments } from "@/lib/payment";

/** Suppliers that are owed money, and their orders, for the payment form. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canRecordPayments(member.role)) return refuse("Your role cannot record supplier payments.", 403);

  return Response.json(await getPaymentOptions(member));
}
