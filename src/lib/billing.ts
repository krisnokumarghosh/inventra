import type { Plan } from "@/generated/prisma/enums";
import { USER_LIMITS } from "@/lib/member";
import { WAREHOUSE_LIMITS } from "@/lib/warehouse";

export const PLANS: Plan[] = ["STARTER", "GROWTH", "SCALE"];

export const PLAN_NAMES: Record<Plan, string> = { STARTER: "Starter", GROWTH: "Growth", SCALE: "Scale" };

/** Feature lines copied from the three cards in src/components/home/Plans.tsx, which does not export them. Warehouse and user limits come from the constants instead. */
export const PLAN_FEATURES: Record<Plan, string[]> = {
  STARTER: ["Core modules"],
  GROWTH: ["Custom roles", "Intelligence"],
  SCALE: ["Approvals & audit", "Priority support"],
};

/** Shown on the billing page. */
export const BILLING_NOTICE = "Payments run in Stripe’s test mode, so no real money is charged. Plans are paid once and do not expire.";

/** A limit as the page shows it: a number, or null when the plan has none. */
export const planLimit = (limit: number) => (Number.isFinite(limit) ? limit : null);

export type BillingPlan = {
  plan: Plan;
  name: string;
  users: number | null;
  warehouses: number | null;
  features: string[];
  current: boolean;
};

export type BillingView = {
  plan: Plan;
  planName: string;
  onTrial?: boolean;
  users: { used: number; limit: number | null };
  warehouses: { used: number; limit: number | null };
  plans: BillingPlan[];
};

/** The billing page's data for one organization. Counts come from the server. */
export function billingView(plan: Plan, usersUsed: number, warehousesUsed: number): BillingView {
  return {
    plan,
    planName: PLAN_NAMES[plan],
    users: { used: usersUsed, limit: planLimit(USER_LIMITS[plan]) },
    warehouses: { used: warehousesUsed, limit: planLimit(WAREHOUSE_LIMITS[plan]) },
    plans: PLANS.map((item) => ({
      plan: item,
      name: PLAN_NAMES[item],
      users: planLimit(USER_LIMITS[item]),
      warehouses: planLimit(WAREHOUSE_LIMITS[item]),
      features: PLAN_FEATURES[item],
      current: item === plan,
    })),
  };
}

/** Whole days until a free trial ends, counting today. */
export const trialDaysLeft = (endsAt: string | Date) => Math.max(1, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86_400_000));
