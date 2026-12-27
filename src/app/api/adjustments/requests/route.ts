import { listPendingAdjustments } from "@/lib/core/adjustments";
import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";

/** Corrections waiting for approval. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("adjustments")?.roles.includes(member.role)) return refuse("Your role cannot open adjustments.", 403);

  return Response.json(await listPendingAdjustments(member));
}
