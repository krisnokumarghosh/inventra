import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getStockDetails } from "@/lib/core/stock";

/** The stock of one product. The id is the product's. */
export async function GET(_request: Request, { params }: RouteContext<"/api/stock/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const details = await getStockDetails(member, (await params).id);
  return details ? Response.json(details) : refuse("We could not find this product.", 404);
}
