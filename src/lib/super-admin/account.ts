import type { MemberRole } from "@/generated/prisma/enums";

export type AccountDetails = {
  account: { id: string; name: string; email: string; verified: boolean; superAdmin: boolean; disabled: boolean; joinedAt: string };
  memberships: { organizationId: string; organization: string; role: MemberRole; disabled: boolean }[];
  sessions: { id: string; ip: string | null; device: string | null; since: string }[];
  failedLogins: { id: string; ip: string | null; at: string }[];
  activity: { id: string; summary: string; success: boolean; organization: string | null; at: string }[];
};
