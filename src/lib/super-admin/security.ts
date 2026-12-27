export const SECURITY_FILTER = ["q", "page"] as const;

export type FailedLoginList = {
  attempts: { id: string; email: string; ip: string | null; at: string }[];
  lastDay: number;
  total: number;
  page: number;
  pages: number;
};
