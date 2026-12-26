import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { getOverview } from "@/lib/core/overview";

export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  return Response.json(await getOverview(member));
}
