import Link from "next/link";
import { Clock, Coins, CreditCard, UserRound } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import type { MemberRole } from "@/generated/prisma/enums";
import { requireRole, requireUser } from "@/lib/core/session";
import { ROLE_LABELS, dashboardPath, menuFor } from "@/lib/dashboard-menu";
import { CURRENCIES } from "@/lib/organization";

const PLAN_LABELS = { STARTER: "Starter (free)", GROWTH: "Growth", SCALE: "Scale" };

/** Home page of one role. Anyone with a different role is turned away. */
export default async function DashboardHome({ role }: { role: MemberRole }) {
  const [{ organization }, user] = await Promise.all([requireRole(role), requireUser()]);
  const currency = CURRENCIES.find(({ value }) => value === organization.currency);

  const facts = [
    { label: "Your role", value: ROLE_LABELS[role], icon: UserRound },
    { label: "Plan", value: PLAN_LABELS[organization.plan], icon: CreditCard },
    { label: "Currency", value: currency ? `${currency.label} (${currency.note})` : organization.currency, icon: Coins },
    { label: "Time zone", value: organization.timezone.replaceAll("_", " "), icon: Clock },
  ];

  return (
    <>
      <DashboardPageHeader title={`Welcome, ${user.name}`} description={`Here is ${organization.name} at a glance.`} />

      <dl className="mt-5 grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        {facts.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-yellow">
              <Icon className="size-4.5" />
            </span>
            <div className="min-w-0">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-sm font-bold wrap-break-word">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <h2 className="mt-7 font-bold">What you can open</h2>
      <p className="mt-0.5 text-sm text-muted">These areas match your role. Their pages are not built yet, so they are still empty.</p>

      <div className="mt-3 grid grid-cols-3 items-start gap-3 max-lg:grid-cols-2 max-md:grid-cols-1">
        {menuFor(role).map((group) => (
          <section key={group.label} aria-label={group.label} className="rounded-xl border border-line bg-white p-2">
            <h3 className="px-2.5 pt-1.5 pb-1 text-sm font-bold">{group.label}</h3>
            <ul>
              {group.items.map(({ slug, label, description, icon: Icon }) => (
                <li key={slug}>
                  <Link href={dashboardPath(role, slug)} className="flex gap-3 rounded-lg px-2.5 py-2 transition-colors duration-300 hover:bg-green-50">
                    <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-green" />
                    <span>
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="block text-sm text-muted">{description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
