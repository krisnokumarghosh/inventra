import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { getTransferOptions, listTransfers, readTransferInput } from "@/lib/core/transfers";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canMoveStock, transferCode, transferErrors } from "@/lib/transfer";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("transfers")?.roles.includes(member.role)) return refuse("Your role cannot open transfers.", 403);

  return Response.json(await listTransfers(member, new URL(request.url).searchParams));
}

/** Asks for stock to be moved. Nothing moves until it is approved and sent. */
export async function POST(request: Request) {
  const member = await requireEditor(canMoveStock, { action: "transfer.request", entity: "transfer", summary: "Tried to request a transfer" }, "Your role cannot request transfers.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const input = await readTransferInput(request);

  try {
    return await prisma.$transaction(
      async (db) => {
        // For the number, which counts up in each organization.
        await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

        const { warehouses, stock } = await getTransferOptions(member, db);
        const from = warehouses.find(({ id }) => id === input.fromId);
        const to = warehouses.find(({ id }) => id === input.toId);
        const errors = transferErrors({ ...input, fromId: from?.id ?? "", toId: to?.id ?? "" }, stock);
        if (!from || !to || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

        const rows = await db.stock.findMany({ where: { organizationId, id: { in: input.lines.map(({ stockId }) => stockId) } } });
        const byId = new Map(rows.map((row) => [row.id, row]));
        const last = await db.stockTransfer.aggregate({ where: { organizationId }, _max: { number: true } });
        const number = (last._max.number ?? 0) + 1;

        const { id } = await db.stockTransfer.create({
          data: {
            organizationId,
            number,
            fromWarehouseId: from.id,
            toWarehouseId: to.id,
            note: input.note || null,
            requestedById: userId,
            items: {
              create: input.lines.map(({ stockId, quantity }) => {
                const { productId, batchNumber, expiryDate } = byId.get(stockId)!;
                return { organizationId, productId, batchNumber, expiryDate, quantity };
              }),
            },
          },
          select: { id: true },
        });

        await writeAudit(member, { action: "transfer.request", entity: "transfer", entityId: id, summary: `Requested transfer ${transferCode(number)} from ${from.name} to ${to.name}` }, db);
        return Response.json({ success: true, id }, { status: 201 });
      },
      { timeout: 30_000 },
    );
  } catch (error) {
    console.error("Could not request transfer", error);
    return refuse("We could not save this transfer. Please try again.", 500);
  }
}
