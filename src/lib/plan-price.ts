import type { Plan } from "@/generated/prisma/enums";

/** Demo prices in US cents, paid once. Starter is free. */
export const PLAN_PRICES: Partial<Record<Plan, number>> = { GROWTH: 4900, SCALE: 9900 };
export const PLAN_CURRENCY = "usd";

const RANK: Record<Plan, number> = { STARTER: 0, GROWTH: 1, SCALE: 2 };

/** Only upwards: nobody pays for the plan they have, or a smaller one. */
export const isUpgrade = (from: Plan, to: Plan) => RANK[to] > RANK[from] && PLAN_PRICES[to] !== undefined;

export const priceText = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export type CheckoutResult = { success: true; url: string } | { success: false; message: string };
export type ConfirmResult = { success: true; planName: string; emailed: boolean } | { success: false; message: string };
