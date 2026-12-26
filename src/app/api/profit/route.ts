import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getProfit } from "@/lib/core/profit";
import { findMenuItem } from "@/lib/dashboard-menu";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("profit")?.roles.includes(member.role)) return refuse("Your role cannot see costs and profit.", 403);

  return Response.json(await getProfit(member, new URL(request.url).searchParams));
}
