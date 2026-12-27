import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { readDisplaySettings } from "@/lib/core/settings";

/** Logo, date format, tax rate and default unit, for the pages of every member. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  return Response.json(await readDisplaySettings(member.organizationId));
}
