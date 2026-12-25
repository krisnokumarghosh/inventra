import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { findSupplierErrors, getSupplierDetails, readSupplierInput, toSupplierData } from "@/lib/core/suppliers";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditSuppliers } from "@/lib/supplier";

const NOT_FOUND = "We could not find this supplier.";
const NOT_ALLOWED = "Your role cannot change suppliers.";

export async function GET(_request: Request, { params }: RouteContext<"/api/suppliers/[id]">) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("suppliers")?.roles.includes(member.role)) return refuse("Your role cannot open suppliers.", 403);

  const details = await getSupplierDetails(member, (await params).id);
  return details ? Response.json(details) : refuse(NOT_FOUND, 404);
}

export async function PUT(request: Request, { params }: RouteContext<"/api/suppliers/[id]">) {
  const { id } = await params;
  const member = await requireEditor(canEditSuppliers, { action: "supplier.update", entity: "supplier", entityId: id, summary: "Tried to edit a supplier" }, NOT_ALLOWED);
  if (member instanceof Response) return member;

  const { organizationId } = member;
  if (!(await prisma.supplier.findFirst({ where: { id, organizationId }, select: { id: true } }))) return refuse(NOT_FOUND, 404);

  const input = await readSupplierInput(request);
  const errors = await findSupplierErrors(input, organizationId, id);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    await prisma.$transaction(async (db) => {
      await db.supplier.update({ where: { id, organizationId }, data: toSupplierData(input) });
      await writeAudit(member, { action: "supplier.update", entity: "supplier", entityId: id, summary: `Edited supplier ${input.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a supplier with this name.", 409);
    console.error("Could not edit supplier", error);
    return refuse("We could not save your changes. Please try again.", 500);
  }
}

/** Archives or restores a supplier. It is never deleted, because past orders will still need it. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/suppliers/[id]">) {
  const { id } = await params;
  const body: { status?: unknown } | null = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== "ACTIVE" && status !== "ARCHIVED") return refuse("Choose active or archived.", 400);

  const archive = status === "ARCHIVED";
  const action = archive ? "supplier.archive" : "supplier.restore";
  const member = await requireEditor(
    canEditSuppliers,
    { action, entity: "supplier", entityId: id, summary: `Tried to ${archive ? "archive" : "restore"} a supplier` },
    NOT_ALLOWED,
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const supplier = await prisma.supplier.findFirst({ where: { id, organizationId }, select: { name: true } });
  if (!supplier) return refuse(NOT_FOUND, 404);

  try {
    await prisma.$transaction(async (db) => {
      // Nothing changes, and nothing is logged, when it already has this status.
      const { count } = await db.supplier.updateMany({ where: { id, organizationId, status: { not: status } }, data: { status } });
      if (count > 0) await writeAudit(member, { action, entity: "supplier", entityId: id, summary: `${archive ? "Archived" : "Restored"} supplier ${supplier.name}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not change supplier status", error);
    return refuse("We could not change this supplier. Please try again.", 500);
  }
}
