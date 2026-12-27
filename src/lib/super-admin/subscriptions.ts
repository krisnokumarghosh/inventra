import type { Plan } from "@/generated/prisma/enums";

export const SUBSCRIPTION_FILTER = ["q", "plan", "sort", "dir", "page"] as const;

export type PlanPaymentRow = {
  id: string;
  organization: string;
  paidBy: { name: string; email: string };
  plan: Plan;
  /** In cents. */
  amount: number;
  currency: string;
  paidAt: string;
  emailed: boolean;
};

export type SubscriptionList = {
  plans: { plan: Plan; organizations: number }[];
  /** One total per currency, in cents. Currencies are never added together. */
  revenue: { currency: string; amount: number; payments: number }[];
  payments: PlanPaymentRow[];
  total: number;
  page: number;
  pages: number;
};
