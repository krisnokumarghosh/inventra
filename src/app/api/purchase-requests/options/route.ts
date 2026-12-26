import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getRequestOptions } from "@/lib/core/purchase-requests";
import { canCreateRequests } from "@/lib/purchase-request";

/** The products a request can ask for. Only people who can create requests need them. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canCreateRequests(member.role)) return refuse("Your role cannot create purchase requests.", 403);

  return Response.json(await getRequestOptions(member));
}
