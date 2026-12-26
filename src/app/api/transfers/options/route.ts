import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getTransferOptions } from "@/lib/core/transfers";
import { canMoveStock } from "@/lib/transfer";

export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canMoveStock(member.role)) return refuse("Your role cannot request transfers.", 403);

  return Response.json(await getTransferOptions(member));
}
