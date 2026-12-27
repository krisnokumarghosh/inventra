import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { listCounts } from "@/lib/core/counts";
import { canCountStock, countCode } from "@/lib/count";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("counts")?.roles.includes(member.role)) return refuse("Your role cannot open cycle counts.", 403);

  return Response.json(await listCounts(member, new URL(request.url).searchParams));
}

/** Starts a count: notes what should be available on every stock line of one warehouse. */
export async function POST(request: Request) {
  const attempt = { action: "count.start", entity: "count" } as const;
  const member = await requireEditor(canCountStock, { ...attempt, summary: "Tried to start a cycle count" }, "Your role cannot count stock.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const body: { warehouseId?: unknown } | null = await request.json().catch(() => null);
  const warehouseId = typeof body?.warehouseId === "string" ? body.warehouseId : "";

  try {
    const result = await prisma.$transaction(async (db) => {
      // Locked for the number, and so two counts of one warehouse cannot start at once: their differences would add up twice.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const warehouse = await db.warehouse.findFirst({ where: { id: warehouseId, organizationId, status: "ACTIVE" }, select: { name: true } });
      if (!warehouse) return { message: "Choose a warehouse." };

      const running = await db.cycleCount.findFirst({ where: { organizationId, warehouseId, status: { in: ["OPEN", "SUBMITTED"] } }, select: { number: true } });
      if (running) return { message: `${countCode(running.number)} is still running for this warehouse. Finish or cancel it first.` };

      const stock = await db.stock.findMany({ where: { organizationId, warehouseId }, select: { id: true, available: true } });
      if (stock.length === 0) return { message: "This warehouse has no stock to count." };

      const last = await db.cycleCount.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const { id } = await db.cycleCount.create({
        data: { organizationId, warehouseId, number, createdById: userId, lines: { create: stock.map(({ id, available }) => ({ stockId: id, expected: available })) } },
        select: { id: true },
      });
      await writeAudit(member, { ...attempt, entityId: id, summary: `Started cycle count ${countCode(number)} of ${warehouse.name}` }, db);
      return { id };
    });
    if (result.id) return Response.json({ success: true, id: result.id }, { status: 201 });

    await writeAudit(member, { ...attempt, summary: `Could not start a cycle count: ${result.message}`, success: false });
    return refuse(result.message!, 409);
  } catch (error) {
    console.error("Could not start cycle count", error);
    return refuse("We could not start this count. Please try again.", 500);
  }
}
