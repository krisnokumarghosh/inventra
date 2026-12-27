import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL, EmptyList } from "@/components/dashboard/list/ListPieces";
import { serverFetch } from "@/lib/core/server";
import { priceText } from "@/lib/plan-price";
import { PLAN_LABELS } from "@/lib/organization";
import { NEW_ORGANIZATION_DAYS, type PlatformOverview } from "@/lib/super-admin/overview";

const PAGES = [
  { href: "/super-admin/organizations", label: "Organizations", text: "Every business on the platform" },
  { href: "/super-admin/subscriptions", label: "Subscriptions", text: "Plans and payments" },
  { href: "/super-admin/users", label: "Users", text: "Every account" },
  { href: "/super-admin/usage", label: "Usage", text: "Records held by each organization" },
  { href: "/super-admin/audit", label: "Audit history", text: "What Super Admins have changed" },
];

const formatDay = (iso: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(iso));

const CARD = "rounded-xl border border-line bg-linear-to-t from-green-50 to-white p-4 shadow-xs";

export default async function OverviewPage() {
  const { organizations, users, months, plans, latest } = await serverFetch<PlatformOverview>("/api/super-admin/overview");

  const cards = [
    { label: "Organizations", value: organizations.total, text: `${organizations.active} active, ${organizations.suspended} suspended` },
    { label: "Suspended", value: organizations.suspended, text: "Closed to their members" },
    { label: "Users", value: users, text: "Accounts on the platform" },
    { label: "New organizations", value: organizations.recent, text: `In the last ${NEW_ORGANIZATION_DAYS} days` },
  ];

  return (
    <>
      <DashboardPageHeader title="Platform overview" description="Every organization on Inventra, at a glance." />

      <ul className="mt-6 grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1 max-sm:gap-3">
        {cards.map(({ label, value, text }) => (
          <li key={label} className={CARD}>
            <p className="text-sm text-muted">{label}</p>
            <p className="type-h4 mt-1 font-semibold tabular-nums">{value}</p>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="plans-title" className="mt-8">
        <h2 id="plans-title" className="font-bold">
          Organizations per plan
        </h2>
        <dl className="mt-3 grid grid-cols-3 gap-4 max-sm:grid-cols-1 max-sm:gap-3">
          {Object.entries(PLAN_LABELS).map(([plan, label]) => (
            <div key={plan} className={CARD}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="type-h4 mt-1 font-semibold tabular-nums">{plans[plan as keyof typeof plans]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="months-title" className="mt-8">
        <h2 id="months-title" className="font-bold">
          Last six months
        </h2>
        <table className="mt-2 w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>Month</th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>New organizations</th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>New users</th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {months.map((row) => (
              <tr key={row.month}>
                <th scope="row" className={`${CELL} font-normal`}>
                  {new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${row.month}-01`))}
                </th>
                <td className={`${CELL} text-right tabular-nums`}>{row.organizations}</td>
                <td className={`${CELL} text-right tabular-nums`}>{row.users}</td>
                <td className={`${CELL} text-right tabular-nums`}>{priceText(row.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="latest-title" className="mt-8">
        <h2 id="latest-title" className="font-bold">
          Latest organizations
        </h2>
        {latest.length === 0 ? (
          <EmptyList icon={Building2} title="No organizations yet" text="They show up here once a business signs up." />
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className={`${CELL} font-semibold`}>Organization</th>
                  <th scope="col" className={`${CELL} font-semibold`}>Plan</th>
                  <th scope="col" className={`${CELL} font-semibold`}>Status</th>
                  <th scope="col" className={`${CELL} font-semibold max-sm:hidden`}>Joined (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {latest.map((organization) => (
                  <tr key={organization.id}>
                    <td className={`${CELL} wrap-anywhere`}>
                      <p className="font-bold">{organization.name}</p>
                      <p className="text-muted">{organization.email}</p>
                    </td>
                    <td className={CELL}>{PLAN_LABELS[organization.plan]}</td>
                    <td className={CELL}>
                      {organization.status === "ACTIVE" ? (
                        <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 font-bold text-green">Active</span>
                      ) : (
                        <span className="inline-block rounded-full bg-danger-100 px-2 py-0.5 font-bold text-danger">Suspended</span>
                      )}
                    </td>
                    <td className={`${CELL} whitespace-nowrap max-sm:hidden`}>
                      <time dateTime={organization.createdAt}>{formatDay(organization.createdAt)}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <nav aria-label="Platform pages" className="mt-8">
        <ul className="grid grid-cols-3 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
          {PAGES.map(({ href, label, text }) => (
            <li key={href}>
              <Link href={href} className="flex h-full items-center justify-between gap-3 rounded-xl border border-line p-4 transition-colors duration-300 hover:border-green hover:bg-green-50">
                <span>
                  <span className="block text-sm font-bold">{label}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-green" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
