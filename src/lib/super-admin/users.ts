import type { MemberRole } from "@/generated/prisma/enums";

export const USER_FILTER = ["q", "verified", "sort", "dir", "page"] as const;

export type AccountRow = {
  id: string;
  name: string;
  email: string;
  verified: boolean;
  superAdmin: boolean;
  disabled: boolean;
  joinedAt: string;
  memberships: { organizationId: string; organization: string; role: MemberRole; disabled: boolean }[];
};

export type AccountList = { users: AccountRow[]; total: number; page: number; pages: number };
