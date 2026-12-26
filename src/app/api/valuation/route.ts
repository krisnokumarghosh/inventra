import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getValuation } from "@/lib/core/valuation";
import { findMenuItem } from "@/lib/dashboard-menu";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("valuation")?.roles.includes(member.role)) return refuse("Your role cannot see what stock is worth.", 403);

  return Response.json(await getValuation(member, new URL(request.url).searchParams));
}
