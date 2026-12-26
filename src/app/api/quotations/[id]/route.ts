import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { acceptableOn, getQuotation } from "@/lib/core/quotations";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditQuotations, isExpired, quotationCode } from "@/lib/quotation";
import { todayIn } from "@/lib/stock";

const NOT_FOUND = "We could not find this quotation.";
const NOT_ALLOWED = "Your role cannot change quotations.";
const MOVED_ON = "This quotation has changed. Refresh the page and look again.";

export async function GET(_request: Request, { params }: RouteContext<"/api/quotations/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("quotations")?.roles.includes(member.role)) return refuse("Your role cannot open quotations.", 403);

  const details = await getQuotation(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

/** Accepts or rejects an open quotation. Accepting does not create a purchase order. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/quotations/[id]">) {
  const { id } = await params;
  const body: { status?: unknown } | null = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "ACCEPTED" && status !== "REJECTED") return refuse("Choose accepted or rejected.", 400);

  const accept = status === "ACCEPTED";
  const action = accept ? "quotation.accept" : "quotation.reject";
  const member = await requireEditor(
    canEditQuotations,
    { action, entity: "quotation", entityId: id, summary: `Tried to ${accept ? "accept" : "reject"} a quotation` },
    NOT_ALLOWED,
  );
  if (member instanceof Response) return member;

  const { organizationId, timezone } = member;
  const quotation = await prisma.quotation.findFirst({
    where: { id, organizationId },
    select: { number: true, status: true, validUntil: true, supplier: { select: { name: true } } },
  });
  if (!quotation) return refuse(NOT_FOUND, 404);
  if (quotation.status !== "OPEN") return refuse(MOVED_ON, 409);

  const code = quotationCode(quotation.number);
  const today = todayIn(timezone);
  const validUntil = quotation.validUntil?.toISOString().slice(0, 10) ?? null;
  if (accept && isExpired(validUntil, today)) {
    await writeAudit(member, { action, entity: "quotation", entityId: id, summary: `Tried to accept expired quotation ${code}`, success: false });
    return refuse("This quotation has expired, so it cannot be accepted.", 409);
  }

  try {
    return await prisma.$transaction(async (db) => {
      // Only while it is still open and, for an acceptance, not expired: the check above can be out of date by now.
      const { count } = await db.quotation.updateMany({
        where: { id, organizationId, status: "OPEN", ...(accept && acceptableOn(today)) },
        data: { status },
      });
      if (count === 0) return refuse(MOVED_ON, 409);

      await writeAudit(
        member,
        { action, entity: "quotation", entityId: id, summary: `${accept ? "Accepted" : "Rejected"} quotation ${code} from ${quotation.supplier.name}` },
        db,
      );
      return Response.json({ success: true, id });
    });
  } catch (error) {
    console.error("Could not change quotation status", error);
    return refuse("We could not change this quotation. Please try again.", 500);
  }
}
