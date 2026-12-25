import { listStockPlaces } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { canChangeStock } from "@/lib/stock";

/** What the adjustment form can choose from. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canChangeStock(member.role)) return refuse("Your role cannot adjust stock.", 403);

  return Response.json(await listStockPlaces(member, new URL(request.url).searchParams.get("product")));
}
