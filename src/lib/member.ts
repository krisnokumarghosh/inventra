import type { MemberRole, MemberStatus, Plan } from "@/generated/prisma/enums";
import { emailError } from "@/lib/validation";

export const MEMBER_EDITORS: MemberRole[] = ["OWNER", "ADMIN"];
export const canManageMembers = (role: MemberRole) => MEMBER_EDITORS.includes(role);

/** Active members and open invitations together. */
export const USER_LIMITS: Record<Plan, number> = { STARTER: 10, GROWTH: Infinity, SCALE: Infinity };
export const userLimitMessage = (plan: Plan) => `Your plan includes ${USER_LIMITS[plan]} users. Disable a member or cancel an invitation first, or move to a bigger plan.`;

export const INVITE_DAYS = 7;

/** Nobody can make an owner, and only the owner can make admins. */
export const rolesFor = (actor: MemberRole): MemberRole[] => {
  const roles: MemberRole[] = ["ADMIN", "INVENTORY_MANAGER", "WAREHOUSE_MANAGER", "PROCUREMENT_OFFICER", "SALES_MANAGER", "FINANCE_OFFICER", "VIEWER"];
  return actor === "OWNER" ? roles : actor === "ADMIN" ? roles.slice(1) : [];
};

/** Whether someone may change a member with this role. Never themself, which callers check. */
export const canManageRole = (actor: MemberRole, target: MemberRole) => rolesFor(actor).includes(target);

export const inviteErrors = (email: string, role: string, actor: MemberRole) => {
  const errors: { email?: string; role?: string } = {};
  const problem = emailError(email) ?? (email.length > 254 ? "Email must be 254 characters or fewer." : undefined);
  if (problem) errors.email = problem;
  if (!rolesFor(actor).includes(role as MemberRole)) errors.role = "Choose a role.";
  return errors;
};

/** Making and changing custom roles is part of the paid plans. Ones already made keep working on any plan. */
export const canUseCustomRoles = (plan: Plan) => plan !== "STARTER";
export const CUSTOM_ROLE_PLAN_MESSAGE = "Custom roles come with the Growth and Scale plans.";
export const MAX_ROLE_NAME = 40;

export type CustomRoleInput = { name: string; baseRole: string; hiddenSections: string[]; readOnly: boolean };
export type CustomRoleErrors = { name?: string; baseRole?: string };

/** Nobody can base a role on Owner, and only the owner can base one on Admin: the same rule as giving roles. */
export const customRoleErrors = ({ name, baseRole }: CustomRoleInput, actor: MemberRole) => {
  const errors: CustomRoleErrors = {};
  if (!name) errors.name = "Name the role.";
  else if (name.length > MAX_ROLE_NAME) errors.name = `Use ${MAX_ROLE_NAME} characters or fewer.`;
  if (!rolesFor(actor).includes(baseRole as MemberRole)) errors.baseRole = "Choose a role to start from.";
  return errors;
};

export type CustomRoleRow = { id: string; name: string; baseRole: MemberRole; hiddenSections: string[]; readOnly: boolean; members: number; canManage: boolean };
export type SaveRoleResult = { success: true } | { success: false; message: string; errors?: CustomRoleErrors };

/** What someone asking to join may ask to be. Who can approve it still follows rolesFor. */
export const JOIN_ROLES = rolesFor("OWNER");

export type JoinInput = { organizationId: string; role: string };
export type JoinErrors = Partial<Record<keyof JoinInput, string>>;

export const joinErrors = ({ organizationId, role }: JoinInput) => {
  const errors: JoinErrors = {};
  if (!/^[a-z0-9]{20,40}$/.test(organizationId)) errors.organizationId = "Enter the organization ID your admin gave you.";
  if (!JOIN_ROLES.includes(role as MemberRole)) errors.role = "Choose a role.";
  return errors;
};

/** The signed-in user's own request, while it is waiting or after it was turned down. */
export type MyJoinRequest = { organization: string; role: MemberRole; rejected: boolean } | null;

export type JoinResult = { success: true } | { success: false; message: string; errors?: JoinErrors };
export type DecisionResult = { success: true; emailed?: boolean } | { success: false; message: string };

export const isInviteToken = (token: string) => /^[\w-]{43}$/.test(token);

export type MemberList = {
  members: { id: string; name: string; email: string; role: MemberRole; customRole: { id: string; name: string } | null; status: MemberStatus; joinedAt: string; isYou: boolean; canManage: boolean }[];
  invitations: { id: string; email: string; role: MemberRole; expiresAt: string; expired: boolean; canManage: boolean }[];
  requests: { id: string; name: string; email: string; role: MemberRole; askedAt: string; canManage: boolean }[];
  customRoles: CustomRoleRow[];
  canUseCustomRoles: boolean;
  /** Users counted against the plan. `limit` is null when there is none. */
  used: number;
  limit: number | null;
  total: number;
  page: number;
  pages: number;
};

export type MemberChange = { action: "role"; role: MemberRole } | { action: "customRole"; customRoleId: string } | { action: "disable" | "enable" };
export type SaveMemberResult = { success: true; token?: string } | { success: false; message: string; errors?: { email?: string; role?: string } };

export type Invite =
  | { state: "invalid" }
  | { state: "open"; organization: string; role: MemberRole; signedInAs: string | null; match: boolean; belongsTo: string | null };

export const MEMBER_FILTER = ["q", "role", "status", "sort", "dir", "page"] as const;
