import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALWAYS_SHOWN, customRoleBlock, hidesPage } from "@/lib/custom-role";
import { readCustomRole } from "@/lib/core/custom-roles";
import { dashboardPath, findMenuItem, groupOf, menuFor } from "@/lib/dashboard-menu";
import { canManageMembers, canManageRole, canUseCustomRoles, customRoleErrors, inviteErrors, isInviteToken, joinErrors, rolesFor, USER_LIMITS, userLimitMessage } from "@/lib/member";

const slugs = (...args: Parameters<typeof menuFor>) => menuFor(...args).flatMap((group) => group.items.map((item) => item.slug));
const none = { hiddenSections: [], readOnly: false };

describe("custom roles only take away", () => {
  it("refuses hidden sections and allows the rest", () => {
    const limits = { hiddenSections: ["products"], readOnly: false };
    expect(customRoleBlock(limits, "/api/products", "GET")).toBe("hidden");
    expect(customRoleBlock(limits, "/api/products/abc", "PATCH")).toBe("hidden");
    expect(customRoleBlock(limits, "/api/suppliers", "GET")).toBeNull();
  });

  it("maps folders to the section that owns them", () => {
    expect(customRoleBlock({ hiddenSections: ["requisitions"], readOnly: false }, "/api/purchase-requests", "GET")).toBe("hidden");
    expect(customRoleBlock({ hiddenSections: ["warehouses"], readOnly: false }, "/api/bins/1", "GET")).toBe("hidden");
    expect(customRoleBlock({ hiddenSections: ["members"], readOnly: false }, "/api/invitations/1", "DELETE")).toBe("hidden");
    expect(customRoleBlock({ hiddenSections: ["products"], readOnly: false }, "/api/overview", "GET")).toBeNull();
  });

  it("blocks every change when read only", () => {
    const limits = { hiddenSections: [], readOnly: true };
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) expect(customRoleBlock(limits, "/api/stock", method)).toBe("readonly");
    expect(customRoleBlock(limits, "/api/stock", "GET")).toBeNull();
    expect(customRoleBlock(limits, "/api/stock", "HEAD")).toBeNull();
  });

  it("keeps shared lists readable, but not writable", () => {
    const limits = { hiddenSections: ["products", "adjustments", "settings"], readOnly: false };
    for (const path of ["/api/categories", "/api/adjustments/options", "/api/settings/display"]) expect(customRoleBlock(limits, path, "GET")).toBeNull();
    expect(customRoleBlock(limits, "/api/categories", "POST")).toBe("hidden");
  });

  it("fails closed", () => {
    expect(customRoleBlock(none, null, "GET")).toBe("hidden");
    expect(customRoleBlock(none, "/api/stock", null)).toBe("hidden");
    expect(customRoleBlock(none, "/dashboard/owner", "GET")).toBe("hidden");
    expect(customRoleBlock(none, "/api/something-new", "GET")).toBe("hidden");
    expect(customRoleBlock(none, "/api/toString", "GET")).toBe("hidden");
    expect(customRoleBlock(none, "/api", "GET")).toBe("hidden");
  });

  it("hides dashboard pages by their section", () => {
    const limits = { hiddenSections: ["products"], readOnly: false };
    expect(hidesPage(limits, "/dashboard/owner/products/abc")).toBe(true);
    expect(hidesPage(limits, "/dashboard/owner/stock")).toBe(false);
    expect(hidesPage(limits, "/dashboard/owner")).toBe(false);
    expect(hidesPage(limits, null)).toBe(true);
  });
});

describe("reading the custom role form", () => {
  const read = (body: unknown) => readCustomRole(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));

  it("keeps only sections the base role has and may hide", async () => {
    const input = await read({ name: " Clerk ", baseRole: "SALES_MANAGER", hiddenSections: ["products", "stock", "billing", 7], readOnly: true });
    expect(input).toEqual({ name: "Clerk", baseRole: "SALES_MANAGER", hiddenSections: ["products"], readOnly: true });
  });

  it("gives empty values for a bad body", async () => {
    expect(await read("nonsense")).toEqual({ name: "", baseRole: "", hiddenSections: [], readOnly: false });
    expect(await readCustomRole(new Request("http://x", { method: "POST", body: "{" }))).toEqual({ name: "", baseRole: "", hiddenSections: [], readOnly: false });
  });
});

describe("menu per role", () => {
  it("gives members and settings to owner and admin only, billing to the owner", () => {
    expect(slugs("OWNER")).toEqual(expect.arrayContaining(["members", "settings", "billing"]));
    expect(slugs("ADMIN")).toEqual(expect.arrayContaining(["members", "settings"]));
    expect(slugs("ADMIN")).not.toContain("billing");
    expect(slugs("VIEWER")).not.toContain("members");
  });

  it("limits working roles to their areas", () => {
    expect(slugs("SALES_MANAGER")).toContain("sales-orders");
    expect(slugs("SALES_MANAGER")).not.toContain("payments");
    expect(slugs("FINANCE_OFFICER")).toContain("payments");
    expect(slugs("FINANCE_OFFICER")).not.toContain("adjustments");
  });

  it("drops hidden sections and empty groups", () => {
    const shown = menuFor("SALES_MANAGER", ["sales-orders", "reservations", "returns"]);
    expect(shown.map((group) => group.label)).not.toContain("Sales");
    expect(ALWAYS_SHOWN).toContain("stock");
  });

  it("builds addresses and finds sections", () => {
    expect(dashboardPath("OWNER")).toBe("/dashboard/owner");
    expect(dashboardPath("INVENTORY_MANAGER", "stock")).toBe("/dashboard/inventory-manager/stock");
    expect(groupOf("products")).toBe("Inventory");
    expect(groupOf("nope")).toBeUndefined();
    expect(findMenuItem("audit")?.label).toBe("Audit history");
  });
});

describe("who may manage whom", () => {
  it("never makes an owner, and only the owner makes admins", () => {
    expect(rolesFor("OWNER")).not.toContain("OWNER");
    expect(rolesFor("OWNER")).toContain("ADMIN");
    expect(rolesFor("ADMIN")).not.toContain("ADMIN");
    expect(rolesFor("VIEWER")).toEqual([]);
    expect(canManageRole("ADMIN", "OWNER")).toBe(false);
    expect(canManageRole("OWNER", "ADMIN")).toBe(true);
    expect(canManageMembers("ADMIN")).toBe(true);
    expect(canManageMembers("SALES_MANAGER")).toBe(false);
  });

  it("validates invitations", () => {
    expect(inviteErrors("a@b.co", "VIEWER", "ADMIN")).toEqual({});
    expect(inviteErrors("nope", "ADMIN", "ADMIN")).toHaveProperty("email");
    expect(inviteErrors("nope", "ADMIN", "ADMIN")).toHaveProperty("role");
    expect(inviteErrors(`${"a".repeat(250)}@b.co`, "VIEWER", "OWNER").email).toContain("254");
  });

  it("validates custom roles", () => {
    const input = { name: "Clerk", baseRole: "VIEWER", hiddenSections: [], readOnly: false };
    expect(customRoleErrors(input, "OWNER")).toEqual({});
    expect(customRoleErrors({ ...input, baseRole: "OWNER" }, "OWNER")).toHaveProperty("baseRole");
    expect(customRoleErrors({ ...input, baseRole: "ADMIN" }, "ADMIN")).toHaveProperty("baseRole");
    expect(customRoleErrors({ ...input, name: "" }, "OWNER")).toHaveProperty("name");
    expect(customRoleErrors({ ...input, name: "x".repeat(41) }, "OWNER")).toHaveProperty("name");
  });

  it("applies plan rules", () => {
    expect(USER_LIMITS.STARTER).toBe(10);
    expect(userLimitMessage("STARTER")).toContain("10 users");
    expect(canUseCustomRoles("STARTER")).toBe(false);
    expect(canUseCustomRoles("GROWTH")).toBe(true);
  });

  it("checks join requests and invite tokens", () => {
    expect(joinErrors({ organizationId: "a".repeat(25), role: "VIEWER" })).toEqual({});
    expect(joinErrors({ organizationId: "short", role: "OWNER" })).toEqual({ organizationId: expect.any(String), role: expect.any(String) });
    expect(isInviteToken("a".repeat(43))).toBe(true);
    expect(isInviteToken("a".repeat(42))).toBe(false);
  });
});

describe("every API folder is placed", () => {
  // These never go through getApiMember, so custom roles do not apply to them.
  const outside = ["auth", "forbidden", "invite", "organizations", "super-admin"];

  it("so a custom role with nothing hidden is not refused from any member route", () => {
    const folders = readdirSync("src/app/api", { withFileTypes: true }).filter((entry) => entry.isDirectory() && !outside.includes(entry.name));
    for (const { name } of folders) expect(customRoleBlock(none, `/api/${name}`, "GET"), name).toBeNull();
  });
});
