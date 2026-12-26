import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { listReceiving } from "@/lib/core/receiving";
import { findMenuItem } from "@/lib/dashboard-menu";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("receiving")?.roles.includes(member.role)) return refuse("Your role cannot open receiving.", 403);

  return Response.json(await listReceiving(member, new URL(request.url).searchParams));
}
