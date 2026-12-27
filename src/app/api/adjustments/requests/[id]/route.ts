import { canApproveStock, type AdjustmentInput } from "@/lib/adjustment";
import { checkAdjustment, saveAdjustment } from "@/lib/core/adjustments";
import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";

/**
 * An owner or admin approves or rejects a waiting correction. Approving checks it again against the stock as it is now:
 * a counted number only stands if the stock is still what was counted against, a moved or removed amount if there is enough.
 * The history shows the person who asked; the audit entry shows who approved. Nobody approves their own request.
 */
export async function PATCH(request: Request, { params }: RouteContext<"/api/adjustments/requests/[id]">) {
  const { id } = await params;
  const body: { decision?: unknown } | null = await request.json().catch(() => null);
  const decision = body?.decision;
  if (decision !== "APPROVED" && decision !== "REJECTED") return refuse("Choose approve or reject.", 400);

  const action = decision === "APPROVED" ? "stock.adjust.approve" : "stock.adjust.reject";
  const attempt = { action, entity: "stock", entityId: id } as const;
  const member = await requireEditor(canApproveStock, { ...attempt, summary: "Tried to decide a stock adjustment request" }, "Only an owner or admin can decide this.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  /** Refused, and the request keeps waiting. */
  const fail = async (message: string, status = 409) => {
    await writeAudit(member, { ...attempt, summary: `Could not decide a stock adjustment request: ${message}`, success: false });
    return refuse(message, status);
  };

  try {
    const problem = await prisma.$transaction(async (db) => {
      // Locked, so it cannot be approved twice.
      await db.$queryRaw`SELECT id FROM adjustment_request WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
      const waiting = await db.adjustmentRequest.findFirst({ where: { id, organizationId } });
      if (!waiting) return { message: "We could not find this request.", status: 404 };
      if (waiting.status !== "PENDING") return { message: "This request has already been decided.", status: 409 };

      if (decision === "APPROVED") {
        if (waiting.requestedById === userId) return { message: "Someone else has to approve your own request.", status: 403 };
        const input = waiting.payload as AdjustmentInput;
        const checked = await checkAdjustment(db, organizationId, input, input.kind === "COUNT");
        if (checked === "changed") return { message: "The stock has changed since this was counted. Reject it and count again.", status: 409 };
        if ("errors" in checked) return { message: `This no longer fits the stock: ${Object.values(checked.errors ?? {})[0]} Reject it.`, status: 409 };
        await saveAdjustment(db, organizationId, waiting.requestedById, input, checked);
      }

      await db.adjustmentRequest.update({ where: { id, organizationId }, data: { status: decision, decidedById: userId, decidedAt: new Date() } });
      await writeAudit(member, { ...attempt, summary: `${decision === "APPROVED" ? "Approved" : "Rejected"} a stock adjustment. ${waiting.summary}` }, db);
      return null;
    });
    return problem ? fail(problem.message, problem.status) : Response.json({ success: true });
  } catch (error) {
    console.error("Could not decide adjustment request", error);
    return refuse("We could not save your decision. Please try again.", 500);
  }
}
