import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { listAuditEntries } from "@/lib/core/audit";
import { findMenuItem } from "@/lib/dashboard-menu";

/** Read only. There is no route for changing or deleting an entry. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("audit")?.roles.includes(member.role)) return refuse("Your role cannot open the audit history.", 403);

  return Response.json(await listAuditEntries(member, new URL(request.url).searchParams));
}
