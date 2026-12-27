export const PLATFORM_AUDIT_FILTER = ["q", "page"] as const;

/** One change made by a Super Admin. The time is an ISO string in UTC. */
export type PlatformAuditRow = {
  id: string;
  createdAt: string;
  summary: string;
  success: boolean;
  user: { name: string; email: string };
  organization: { name: string } | null;
};

export type PlatformAuditList = { entries: PlatformAuditRow[]; total: number; page: number; pages: number };
