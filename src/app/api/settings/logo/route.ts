import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { prisma } from "@/lib/prisma";
import { LOGO_RULE, LOGO_TYPES, MAX_LOGO_BYTES, canEditSettings } from "@/lib/settings";

const audit = { action: "organization.logo", entity: "organization" as const };

/** The first bytes of each kind of picture, so a renamed file of another kind is not accepted. */
const looksLike: Record<string, (file: Buffer) => boolean> = {
  "image/png": (file) => file.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/jpeg": (file) => file.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
  "image/webp": (file) => file.toString("latin1", 0, 4) === "RIFF" && file.toString("latin1", 8, 12) === "WEBP",
};

/** The logo to store, or null when it is not an allowed picture. */
function checkedLogo(value: string) {
  const [, type, data] = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value) ?? [];
  if (!LOGO_TYPES.includes(type)) return null;
  const file = Buffer.from(data, "base64");
  return file.length <= MAX_LOGO_BYTES && looksLike[type](file) ? `data:${type};base64,${file.toString("base64")}` : null;
}

/** Changes or removes the organization's logo. */
export async function PUT(request: Request) {
  const member = await requireEditor(canEditSettings, { ...audit, summary: "Tried to change the logo" }, "Your role cannot change settings.");
  if (member instanceof Response) return member;

  const body: { logo?: unknown } | null = await request.json().catch(() => null);
  if (typeof body?.logo !== "string") return refuse(LOGO_RULE, 400);
  const logo = body.logo === "" ? null : checkedLogo(body.logo);
  const { organizationId } = member;

  if (body.logo !== "" && !logo) {
    await writeAudit(member, { ...audit, entityId: organizationId, summary: "Could not change the logo: the file was not an allowed picture", success: false });
    return refuse(LOGO_RULE, 400);
  }

  try {
    await prisma.$transaction(async (db) => {
      await db.organization.update({ where: { id: organizationId }, data: { logo } });
      await writeAudit(member, { ...audit, entityId: organizationId, summary: logo ? "Changed the logo" : "Removed the logo" }, db);
    });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Could not change the logo", error);
    return refuse("We could not save this. Please try again.", 500);
  }
}
