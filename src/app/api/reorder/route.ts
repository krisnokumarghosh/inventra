import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { listReorder } from "@/lib/core/reorder";
import { findMenuItem } from "@/lib/dashboard-menu";

/** Products that need ordering. Read only, so no audit entry. The role check is repeated here, not only on the page. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("reorder")?.roles.includes(member.role)) return refuse("Your role cannot open reorder.", 403);

  return Response.json(await listReorder(member, new URL(request.url).searchParams));
}
