import type { MemberRole } from "@/generated/prisma/enums";
import { ALWAYS_SHOWN } from "@/lib/custom-role";
import { menuFor } from "@/lib/dashboard-menu";
import type { CustomRoleInput } from "@/lib/member";

/** Reads the role form. Only sections the base role can open, and may hide, are kept. */
export async function readCustomRole(request: Request): Promise<CustomRoleInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const baseRole = typeof body?.baseRole === "string" ? body.baseRole : "";
  const sent: unknown[] = Array.isArray(body?.hiddenSections) ? body.hiddenSections : [];
  const hideable = menuFor(baseRole as MemberRole, ALWAYS_SHOWN).flatMap(({ items }) => items.map(({ slug }) => slug));

  return {
    name: typeof body?.name === "string" ? body.name.trim() : "",
    baseRole,
    hiddenSections: hideable.filter((slug) => sent.includes(slug)),
    readOnly: body?.readOnly === true,
  };
}
