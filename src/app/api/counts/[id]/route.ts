import type { CountStatus } from "@/generated/prisma/enums";
import { canApproveStock } from "@/lib/adjustment";
import { CountProblem, applyCount, getCount } from "@/lib/core/counts";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { COUNT_ACTIONS, canCountStock, countCode, type CountAction, type CountEntry } from "@/lib/count";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { quantityError } from "@/lib/stock";

export async function GET(_request: Request, { params }: RouteContext<"/api/counts/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("counts")?.roles.includes(member.role)) return refuse("Your role cannot open cycle counts.", 403);

  const count = await getCount(member, (await params).id);
  return count ? Response.json(count) : refuse("We could not find this count.", 404);
}

/** The status a count must be in for each step, and the one it gets. Saving keeps it. */
const STEPS: Record<CountAction, { from: CountStatus[]; to?: CountStatus; done: string }> = {
  save: { from: ["OPEN"], done: "Saved" },
  submit: { from: ["OPEN"], to: "SUBMITTED", done: "Sent in" },
  approve: { from: ["SUBMITTED"], to: "APPROVED", done: "Approved" },
  cancel: { from: ["OPEN", "SUBMITTED"], to: "CANCELLED", done: "Cancelled" },
};

/** Saves the counted numbers, sends them in, approves (which changes the stock) or cancels. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/counts/[id]">) {
  const { id } = await params;
  const body: { action?: unknown; lines?: unknown } | null = await request.json().catch(() => null);
  const action = COUNT_ACTIONS.find((known) => known === body?.action);
  if (!action) return refuse("Choose what to do.", 400);

  const attempt = { action: `count.${action}`, entity: "count", entityId: id } as const;
  const member = await requireEditor(
    action === "approve" ? canApproveStock : canCountStock,
    { ...attempt, summary: `Tried to ${action} a cycle count` },
    action === "approve" ? "Only an owner or admin can approve a count." : "Your role cannot count stock.",
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const entries = (Array.isArray(body?.lines) ? body.lines : []).filter(
    (line): line is CountEntry => typeof line?.id === "string" && typeof line?.counted === "string",
  );

  try {
    const problem = await prisma.$transaction(
      async (db) => {
        // Locked, so numbers cannot change while it is sent in, and it cannot be approved twice.
        await db.$queryRaw`SELECT id FROM cycle_count WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
        const count = await db.cycleCount.findFirst({
          where: { id, organizationId },
          include: { lines: { include: { stock: { select: { product: { select: { unit: true } } } } } } },
        });
        if (!count) return { message: "We could not find this count.", status: 404 };
        const step = STEPS[action];
        if (!step.from.includes(count.status)) return { message: "Someone else has changed this count. Look at it again.", status: 409 };

        let changed = 0;
        if (action === "save" || action === "submit") {
          const lines = new Map(count.lines.map((line) => [line.id, line]));
          const errors: Record<string, string> = {};
          const counted = new Map(count.lines.map((line) => [line.id, line.counted?.toString() ?? ""]));
          for (const entry of entries) {
            const line = lines.get(entry.id);
            if (!line) return { message: "A line does not belong to this count.", status: 400 };
            const value = entry.counted.trim();
            const error = value && quantityError(value, line.stock.product.unit, true);
            if (error) errors[entry.id] = error;
            else counted.set(entry.id, value);
          }
          if (Object.keys(errors).length > 0) return { message: "Check the highlighted numbers.", status: 400, errors };
          if (action === "submit" && ![...counted.values()].some(Boolean)) return { message: "Count at least one line before sending it in.", status: 400 };

          for (const { id: lineId } of entries) {
            await db.cycleCountLine.update({ where: { id: lineId, countId: id }, data: { counted: counted.get(lineId) || null } });
          }
        }
        if (action === "approve") changed = await applyCount(db, organizationId, count);

        if (step.to) {
          await db.cycleCount.update({ where: { id, organizationId }, data: { status: step.to, ...((action === "approve" || action === "cancel") && { closedAt: new Date() }) } });
          const applied = action === "approve" ? `, ${changed} stock ${changed === 1 ? "line" : "lines"} corrected` : "";
          await writeAudit(member, { ...attempt, summary: `${step.done} cycle count ${countCode(count.number)}${applied}` }, db);
        }
        return null;
      },
      { timeout: 60_000 },
    );
    if (!problem) return Response.json({ success: true });

    await writeAudit(member, { ...attempt, summary: `Could not ${action} a cycle count: ${problem.message}`, success: false });
    return refuse(problem.message, problem.status, problem.errors);
  } catch (error) {
    if (error instanceof CountProblem) {
      await writeAudit(member, { ...attempt, summary: `Could not approve a cycle count: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    console.error(`Could not ${action} cycle count`, error);
    return refuse("We could not save this count. Please try again.", 500);
  }
}
