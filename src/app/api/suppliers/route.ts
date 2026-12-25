import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { isDuplicate } from "@/lib/core/products";
import { findSupplierErrors, listSuppliers, readSupplierInput, toSupplierData } from "@/lib/core/suppliers";
import { findMenuItem } from "@/lib/dashboard-menu";
import { prisma } from "@/lib/prisma";
import { canEditSuppliers } from "@/lib/supplier";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("suppliers")?.roles.includes(member.role)) return refuse("Your role cannot open suppliers.", 403);

  return Response.json(await listSuppliers(member, new URL(request.url).searchParams));
}

export async function POST(request: Request) {
  const member = await requireEditor(
    canEditSuppliers,
    { action: "supplier.create", entity: "supplier", summary: "Tried to add a supplier" },
    "Your role cannot change suppliers.",
  );
  if (member instanceof Response) return member;

  const { organizationId } = member;
  const input = await readSupplierInput(request);
  const errors = await findSupplierErrors(input, organizationId);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    await prisma.$transaction(async (db) => {
      const { id } = await db.supplier.create({ data: { ...toSupplierData(input), organizationId }, select: { id: true } });
      await writeAudit(member, { action: "supplier.create", entity: "supplier", entityId: id, summary: `Added supplier ${input.name}` }, db);
    });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return refuse("You already have a supplier with this name.", 409);
    console.error("Could not add supplier", error);
    return refuse("We could not add this supplier. Please try again.", 500);
  }
}
