import { SIGNED_OUT, getApiMember, refuse, writeAudit } from "@/lib/core/member";
import { getPurchaseRequest, readDecision } from "@/lib/core/purchase-requests";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { DECISIONS, MAX_REQUEST_NOTE, canCancelRequest, canDecideRequest, requestCode, type Decision } from "@/lib/purchase-request";

const NOT_FOUND = "We could not find this request.";
const MOVED_ON = "This request has already been decided. Refresh the page and look again.";

/** What each decision does. Only a pending request can take one. */
const CHANGES: Record<Decision, { action: string; status: "APPROVED" | "REJECTED" | "CANCELLED"; done: string; denied: string }> = {
  approve: { action: "purchaseRequest.approve", status: "APPROVED", done: "Approved", denied: "Your role cannot approve purchase requests, or this is your own request." },
  reject: { action: "purchaseRequest.reject", status: "REJECTED", done: "Rejected", denied: "Your role cannot reject purchase requests, or this is your own request." },
  cancel: { action: "purchaseRequest.cancel", status: "CANCELLED", done: "Cancelled", denied: "Only the requester, an owner or an admin can cancel this request." },
};

export async function GET(_request: Request, { params }: RouteContext<"/api/purchase-requests/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("requisitions")?.roles.includes(member.role)) return refuse("Your role cannot open purchase requests.", 403);

  const details = await getPurchaseRequest(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Approves, rejects or cancels a pending request. Only one decision can win, even if two arrive at once. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/purchase-requests/[id]">) {
  const { id } = await params;
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const { action, reason } = await readDecision(request);
  if (!DECISIONS.includes(action as Decision)) return refuse("Choose approve, reject or cancel.", 400);
  if (reason.length > MAX_REQUEST_NOTE) return refuse(`Use ${MAX_REQUEST_NOTE} characters or fewer.`, 400, { reason: `Use ${MAX_REQUEST_NOTE} characters or fewer.` });

  const decision = action as Decision;
  const change = CHANGES[decision];
  const { organizationId, userId, role } = member;
  const found = await prisma.purchaseRequest.findFirst({
    where: { id, organizationId },
    select: { number: true, status: true, requestedById: true, requestedBy: { select: { name: true } } },
  });
  if (!found) return refuse(NOT_FOUND, 404);

  const allowed = decision === "cancel" ? canCancelRequest(role, found.requestedById, userId) : canDecideRequest(role, found.requestedById, userId);
  if (!allowed) {
    await writeAudit(member, { action: change.action, entity: "purchaseRequest", entityId: id, summary: `Tried to ${decision} purchase request ${requestCode(found.number)}`, success: false });
    return refuse(change.denied, 403);
  }
  if (found.status !== "PENDING") return refuse(MOVED_ON, 409);

  try {
    return await prisma.$transaction(async (db) => {
      // Only from PENDING, so two decisions cannot both win.
      const { count } = await db.purchaseRequest.updateMany({
        where: { id, organizationId, status: "PENDING" },
        data: { status: change.status, decidedById: userId, decidedAt: new Date(), decisionNote: decision === "cancel" ? null : reason || null },
      });
      if (count === 0) return refuse(MOVED_ON, 409);

      const summary = `${change.done} purchase request ${requestCode(found.number)} from ${found.requestedBy.name}${reason && decision !== "cancel" ? `: ${reason}` : ""}`;
      await writeAudit(member, { action: change.action, entity: "purchaseRequest", entityId: id, summary }, db);
      return Response.json({ success: true, id });
    });
  } catch (error) {
    console.error(`Could not ${decision} purchase request`, error);
    return refuse("We could not change this request. Please try again.", 500);
  }
}
