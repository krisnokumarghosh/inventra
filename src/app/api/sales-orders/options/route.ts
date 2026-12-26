import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getSalesOptions } from "@/lib/core/sales-orders";
import { canEditSalesOrders } from "@/lib/sales-order";

export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canEditSalesOrders(member.role)) return refuse("Your role cannot create sales orders.", 403);

  return Response.json(await getSalesOptions(member));
}
