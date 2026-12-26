import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getOrderOptions } from "@/lib/core/purchase-orders";
import { canEditPurchaseOrders } from "@/lib/purchase-order";

/** Suppliers, their products and prices, for the order form. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canEditPurchaseOrders(member.role)) return refuse("Your role cannot change purchase orders.", 403);

  return Response.json(await getOrderOptions(member));
}
