import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { listReturnable } from "@/lib/core/returns";
import { canCreateReturn } from "@/lib/return";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  const kind = new URL(request.url).searchParams.get("kind") === "purchase" ? "purchase" : "sales";
  if (!canCreateReturn(kind, member.role)) return refuse("Your role cannot record these returns.", 403);

  return Response.json(await listReturnable(member, kind));
}
