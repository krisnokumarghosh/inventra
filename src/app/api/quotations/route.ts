import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { dayValue, findQuotationSupplier, findQuotationUnits, listQuotations, quotationSummary, readQuotationInput } from "@/lib/core/quotations";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditQuotations, quotationErrors } from "@/lib/quotation";
import { todayIn } from "@/lib/stock";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("quotations")?.roles.includes(member.role)) return refuse("Your role cannot open quotations.", 403);

  return Response.json(await listQuotations(member, new URL(request.url).searchParams));
}

/** Records a quotation from a supplier. It is open until it is accepted or rejected. */
export async function POST(request: Request) {
  const member = await requireEditor(
    canEditQuotations,
    { action: "quotation.create", entity: "quotation", summary: "Tried to record a quotation" },
    "Your role cannot change quotations.",
  );
  if (member instanceof Response) return member;

  const { organizationId, userId, timezone } = member;
  const input = await readQuotationInput(request);

  try {
    return await prisma.$transaction(async (db) => {
      // Locked until the end, so two quotations never get the same number.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

      const supplier = await findQuotationSupplier(organizationId, input.supplierId, db);
      const units = await findQuotationUnits(organizationId, input.lines.map(({ productId }) => productId), db);
      const errors = quotationErrors({ ...input, supplierId: supplier ? input.supplierId : "" }, units, todayIn(timezone));
      if (!supplier || Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

      const last = await db.quotation.aggregate({ where: { organizationId }, _max: { number: true } });
      const number = (last._max.number ?? 0) + 1;
      const { id } = await db.quotation.create({
        data: {
          organizationId,
          number,
          supplierId: input.supplierId,
          validUntil: dayValue(input.validUntil),
          note: input.note || null,
          createdById: userId,
        },
        select: { id: true },
      });
      await db.quotationItem.createMany({
        data: input.lines.map(({ productId, quantity, price }) => ({ organizationId, quotationId: id, productId, quantity, unitPrice: price })),
      });
      await writeAudit(member, { action: "quotation.create", entity: "quotation", entityId: id, summary: quotationSummary("Recorded", number, supplier.name, input.lines) }, db);
      return Response.json({ success: true, id }, { status: 201 });
    });
  } catch (error) {
    console.error("Could not record quotation", error);
    return refuse("We could not save this quotation. Please try again.", 500);
  }
}
