import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getQuotationOptions } from "@/lib/core/quotations";
import { findMenuItem } from "@/lib/dashboard-menu";

/** Suppliers and products, for the filters, the form and the comparison. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("quotations")?.roles.includes(member.role)) return refuse("Your role cannot open quotations.", 403);

  return Response.json(await getQuotationOptions(member));
}
