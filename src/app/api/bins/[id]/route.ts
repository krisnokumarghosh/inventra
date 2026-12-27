import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";
import { canEditWarehouses } from "@/lib/warehouse";

/** Removes a bin. Stock in it stays in the warehouse, without a bin. */
export async function DELETE(_request: Request, { params }: RouteContext<"/api/bins/[id]">) {
  const { id } = await params;
  const attempt = { action: "bin.delete", entity: "bin", entityId: id } as const;
  const member = await requireEditor(canEditWarehouses, { ...attempt, summary: "Tried to remove a bin" }, "Your role cannot change bins.");
  if (member instanceof Response) return member;

  const { organizationId } = member;
  try {
    const removed = await prisma.$transaction(async (db) => {
      // Locked, so nothing can be put in it while it is emptied.
      await db.$queryRaw`SELECT id FROM bin WHERE id = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
      const bin = await db.bin.findFirst({ where: { id, organizationId, warehouse: { status: "ACTIVE" } }, include: { warehouse: { select: { name: true } } } });
      if (!bin) return false;
      const { count } = await db.stock.updateMany({ where: { organizationId, binId: id }, data: { binId: null } });
      await db.bin.delete({ where: { id, organizationId } });
      await writeAudit(member, { ...attempt, summary: `Removed bin ${bin.code} from ${bin.warehouse.name}${count > 0 ? `, ${count} stock ${count === 1 ? "line was" : "lines were"} in it` : ""}` }, db);
      return true;
    });
    if (removed) return Response.json({ success: true });

    await writeAudit(member, { ...attempt, summary: "Could not remove a bin: not found", success: false });
    return refuse("We could not find an active warehouse or bin. Refresh and try again.", 404);
  } catch (error) {
    console.error("Could not remove bin", error);
    return refuse("We could not remove this bin. Please try again.", 500);
  }
}
