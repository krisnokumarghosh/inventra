import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { findRequestUnits, listPurchaseRequests, readRequestInput } from "@/lib/core/purchase-requests";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canCreateRequests, requestErrors, requestSummary } from "@/lib/purchase-request";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("requisitions")?.roles.includes(member.role)) return refuse("Your role cannot open purchase requests.", 403);

  return Response.json(await listPurchaseRequests(member, new URL(request.url).searchParams));
}

/** Saves a new purchase request. It waits for an owner or admin to decide. */
export async function POST(request: Request) {
  const member = await requireEditor(
    canCreateRequests,
    { action: "purchaseRequest.create", entity: "purchaseRequest", summary: "Tried to create a purchase request" },
    "Your role cannot create purchase requests.",
  );
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const input = await readRequestInput(request);

  try {
    return await prisma.$transaction(async (db) => {
      // Locked until the end, so two requests never get the same number.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

      const units = await findRequestUnits(organizationId, input.lines.map(({ productId }) => productId), db);
      const errors = requestErrors(input, units);
      if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

      const last = await db.purchaseRequest.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const { id } = await db.purchaseRequest.create({
        data: { organizationId, number, requestedById: userId, note: input.note || null },
        select: { id: true },
      });
      await db.purchaseRequestItem.createMany({
        data: input.lines.map(({ productId, quantity }) => ({ organizationId, requestId: id, productId, quantity })),
      });
      await writeAudit(member, { action: "purchaseRequest.create", entity: "purchaseRequest", entityId: id, summary: requestSummary("Created", number, input.lines.length) }, db);
      return Response.json({ success: true, id }, { status: 201 });
    });
  } catch (error) {
    console.error("Could not create purchase request", error);
    return refuse("We could not save this request. Please try again.", 500);
  }
}
