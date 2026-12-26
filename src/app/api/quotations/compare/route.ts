import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getQuotationComparison } from "@/lib/core/quotations";
import { findMenuItem } from "@/lib/dashboard-menu";

/** Every quotation's unit price for one product: `?product=<id>`. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("quotations")?.roles.includes(member.role)) return refuse("Your role cannot open quotations.", 403);

  const productId = new URL(request.url).searchParams.get("product")?.trim() ?? "";
  if (!productId) return refuse("Choose a product to compare.", 400);

  const comparison = await getQuotationComparison(member, productId);
  return comparison ? Response.json(comparison) : refuse("We could not find this product.", 404);
}
