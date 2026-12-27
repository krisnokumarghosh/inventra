import type { Prisma } from "@/generated/prisma/client";
import type { MemberRole } from "@/generated/prisma/enums";
import { canEditProducts } from "@/lib/product";
import { prisma } from "@/lib/prisma";
import { getMembership, getUserSession } from "./session";

type AuditEntry = { action: string; entity: "product" | "category" | "warehouse" | "stock" | "supplier" | "purchaseOrder" | "transfer" | "salesOrder" | "member" | "organization" | "purchaseRequest" | "quotation" | "payment" | "report"; entityId?: string; summary: string; success?: boolean };

/** Who is calling the API, and for which organization. Null when signed out or without an organization. */
export async function getApiMember() {
  const user = await getUserSession();
  const membership = user && (await getMembership(user.id));
  // A suspended organization's data is closed to all its members.
  if (!membership || membership.organization.status === "SUSPENDED") return null;

  const { id, plan, timezone, trialEndsAt } = membership.organization;
  return { userId: user.id, role: membership.role, organizationId: id, plan, timezone, onTrial: trialEndsAt !== null };
}

export type ApiMember = NonNullable<Awaited<ReturnType<typeof getApiMember>>>;

/** Pass the transaction as `db`, so a change is never saved without its audit entry. */
export const writeAudit = (member: ApiMember, entry: AuditEntry, db: Prisma.TransactionClient = prisma) =>
  db.auditLog.create({ data: { ...entry, organizationId: member.organizationId, userId: member.userId } });

export const refuse = (message: string, status: number, errors?: object) => Response.json({ success: false, message, errors }, { status });

export const SIGNED_OUT = "Your session has ended. Log in and try again.";

type Attempt = Omit<AuditEntry, "success">;

/** The member when their role is allowed, otherwise the answer to send back. Refused attempts are logged. */
export async function requireEditor(isAllowed: (role: MemberRole) => boolean, attempt: Attempt, message: string): Promise<ApiMember | Response> {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (isAllowed(member.role)) return member;

  await writeAudit(member, { ...attempt, success: false });
  return refuse(message, 403);
}

export const requireProductEditor = (attempt: Attempt) => requireEditor(canEditProducts, attempt, "Your role can view products, but not change them.");
