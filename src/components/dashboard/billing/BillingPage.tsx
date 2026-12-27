import { Check } from "lucide-react";
import ConfirmPayment from "@/components/dashboard/billing/ConfirmPayment";
import UpgradeButton from "@/components/dashboard/billing/UpgradeButton";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import type { MemberRole } from "@/generated/prisma/enums";
import { BILLING_NOTICE, type BillingView } from "@/lib/billing";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { PLAN_PRICES, isUpgrade, priceText } from "@/lib/plan-price";

export default async function BillingPage({ role, sessionId }: { role: MemberRole; sessionId?: string }) {
  await requireRole(role);
  const billing = await serverFetch<BillingView>("/api/billing");

  return (
    <>
      <DashboardPageHeader title="Billing" description={billing.onTrial ? `You are on a free trial of the ${billing.planName} plan.` : `You are on the ${billing.planName} plan.`} />

      {sessionId && <ConfirmPayment sessionId={sessionId} back={dashboardPath(role, "billing")} />}

      <p role="note" className="mt-6 rounded-lg border border-line p-4 text-sm">
        {BILLING_NOTICE}
      </p>

      <section aria-labelledby="usage-heading" className="mt-8">
        <h2 id="usage-heading" className="type-h4 font-bold">
          Usage on your plan
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <UsageMeter label="Users" unit="users" used={billing.users.used} limit={billing.users.limit} />
          <UsageMeter label="Active warehouses" unit="warehouses" used={billing.warehouses.used} limit={billing.warehouses.limit} />
        </div>
      </section>

      <section aria-labelledby="plans-heading" className="mt-8">
        <h2 id="plans-heading" className="type-h4 font-bold">
          Compare plans
        </h2>
        <div className="mt-4 grid grid-cols-3 gap-4 max-lg:grid-cols-1">
          {billing.plans.map((plan) => (
            <article
              key={plan.plan}
              aria-current={plan.current ? "true" : undefined}
              className={`flex flex-col rounded-2xl border p-6 ${plan.current ? "border-ink" : "border-line"}`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="type-h4 font-bold">{plan.name}</h3>
                {plan.current && <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-sm font-bold">Your plan</span>}
              </div>
              <ul className="mt-5 flex flex-col gap-3 text-sm">
                <PlanLine text={plan.warehouses === null ? "Unlimited warehouses" : `Up to ${plan.warehouses} active ${plan.warehouses === 1 ? "warehouse" : "warehouses"}`} />
                <PlanLine text={plan.users === null ? "Unlimited users" : `Up to ${plan.users} users`} />
                {plan.features.map((feature) => (
                  <PlanLine key={feature} text={feature} />
                ))}
              </ul>
              {isUpgrade(billing.onTrial ? "STARTER" : billing.plan, plan.plan) && (
                <div className="mt-auto pt-6">
                  <UpgradeButton plan={plan.plan} label={`Upgrade for ${priceText(PLAN_PRICES[plan.plan]!)}`} />
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function UsageMeter({ label, unit, used, limit }: { label: string; unit: string; used: number; limit: number | null }) {
  if (limit === null) {
    return (
      <div className="rounded-lg border border-line p-4">
        <h3 className="font-bold">{label}</h3>
        <p className="mt-1 text-sm text-muted">
          {used} {unit} · no limit on your plan
        </p>
      </div>
    );
  }

  const full = used >= limit;
  return (
    <div className="rounded-lg border border-line p-4">
      <h3 className="font-bold">{label}</h3>
      <p className="mt-1 text-sm text-muted">
        {used} of {limit} {unit} used
      </p>
      <progress className="mt-3 h-2 w-full" max={limit} value={Math.min(used, limit)} aria-label={`${label}: ${used} of ${limit} used`} />
      {full && <p className="mt-2 text-sm font-bold text-danger">You have reached your plan’s limit.</p>}
    </div>
  );
}

function PlanLine({ text }: { text: string }) {
  return (
    <li className="flex items-center gap-3 border-t border-line pt-3">
      <Check aria-hidden="true" strokeWidth={2.5} className="size-4 shrink-0" />
      {text}
    </li>
  );
}
