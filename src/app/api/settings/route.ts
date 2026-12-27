import { Prisma } from "@/generated/prisma/client";
import type { BusinessType, ProductUnit } from "@/generated/prisma/enums";
import { SIGNED_OUT, getApiMember, refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { SETTINGS_SELECT, isCurrencyLocked, readSettings, toSettingsInput } from "@/lib/core/settings";
import { prisma } from "@/lib/prisma";
import { CURRENCY_LOCK_REASON, SETTINGS_FIELD_LABELS, canEditSettings, changedFields, settingsErrors, type SettingsInput } from "@/lib/settings";

/** Thrown to undo everything done so far. */
class Rejected extends Error {}

const audit = { action: "organization.update", entity: "organization" as const };

/** The organization's settings. Only owners and admins may open them. */
export async function GET() {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!canEditSettings(member.role)) return refuse("Your role cannot open settings.", 403);

  const settings = await readSettings(member.organizationId);
  if (!settings) return refuse("We could not find this organization.", 404);
  return Response.json(settings);
}

/** Changes the organization's settings. Only the fields that differ are written and listed in the audit trail. */
export async function PATCH(request: Request) {
  const member = await requireEditor(canEditSettings, { ...audit, summary: "Tried to change the organization settings" }, "Your role cannot change settings.");
  if (member instanceof Response) return member;

  const { organizationId, userId } = member;
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof SettingsInput) => {
    const value = body?.[field];
    return typeof value === "string" ? value.trim() : "";
  };
  /** "07.50" and "7.5" are the same rate. Anything that is not a number is left for the check to refuse. */
  const percent = (field: keyof SettingsInput) => (/^\d+(\.\d{1,2})?$/.test(text(field)) ? String(Number(text(field))) : text(field));
  const input: SettingsInput = {
    name: text("name"),
    businessType: text("businessType"),
    email: text("email").toLowerCase(),
    currency: text("currency"),
    timezone: text("timezone"),
    brandColor: text("brandColor").toLowerCase(),
    dateFormat: text("dateFormat"),
    taxRate: percent("taxRate"),
    defaultUnit: text("defaultUnit") as SettingsInput["defaultUnit"],
    holdingRate: percent("holdingRate"),
    adjustmentApproval: body?.adjustmentApproval === true,
  };

  // A switch left out of the request must not turn approval off.
  if (typeof body?.adjustmentApproval !== "boolean") return refuse("Check the highlighted fields.", 400);
  const errors = settingsErrors(input);
  if (Object.keys(errors).length > 0) return refuse("Check the highlighted fields.", 400, errors);

  try {
    await prisma.$transaction(async (db) => {
      // Same lock as the purchase orders and member changes, so a new order cannot slip in during the currency check.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;

      // Read again under the lock: the person asking may have just lost their own role.
      const me = await db.member.findUnique({ where: { organizationId_userId: { organizationId, userId } } });
      if (!me || me.status !== "ACTIVE" || !canEditSettings(me.role)) throw new Rejected("Your role cannot change settings.");

      const current = await db.organization.findUnique({
        where: { id: organizationId },
        select: SETTINGS_SELECT,
      });
      if (!current) throw new Rejected("We could not find this organization.");

      const fields = changedFields(toSettingsInput(current), input);
      if (fields.length === 0) return;

      // Old amounts would be relabelled without conversion, so the currency stays once anything uses it.
      if (fields.includes("currency") && (await isCurrencyLocked(organizationId, db))) throw new Rejected(CURRENCY_LOCK_REASON);

      await db.organization.update({
        where: { id: organizationId },
        data: { ...input, businessType: input.businessType as BusinessType, defaultUnit: (input.defaultUnit || null) as ProductUnit | null },
      });
      const list = fields.map((field) => SETTINGS_FIELD_LABELS[field]).join(", ");
      await writeAudit(member, { ...audit, entityId: organizationId, summary: `Changed ${list}` }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Rejected) {
      await writeAudit(member, { ...audit, entityId: organizationId, summary: `Could not change settings: ${error.message}`, success: false });
      return refuse(error.message, 409);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const message = "An organization with this email already exists.";
      await writeAudit(member, { ...audit, entityId: organizationId, summary: "Could not change settings: business email is already used", success: false });
      return refuse(message, 409, { email: message });
    }
    console.error("Could not change settings", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
