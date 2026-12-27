import Link from "next/link";
import { ArrowLeft, CreditCard, Users } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { CELL, EmptyList, ListFooter } from "@/components/dashboard/list/ListPieces";
import PlanForm from "@/components/super-admin/organizations/PlanForm";
import OrganizationStatusButton from "@/components/super-admin/organizations/OrganizationStatusButton";
import { PLAN_NAMES } from "@/lib/billing";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { BUSINESS_TYPES } from "@/lib/organization";
import { formatDay } from "@/lib/stock";
import { ORGANIZATION_STATUS_LABELS, type OrganizationDetails as Details } from "@/lib/super-admin/organizations";

const BASE = "/super-admin/organizations";

const money = (cents: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

export default async function OrganizationDetails({ id, searchParams }: { id: string; searchParams: SearchParams }) {
  await requireSuperAdmin();
  const filter = readFilter(["page"], searchParams);
  const path = `${BASE}/${encodeURIComponent(id)}`;
  const { organization, limits, counts, members, totalMembers, page, pages, payments } = await serverFetch<Details>(`/api${path}${listQuery(filter)}`);

  const settings: [string, string][] = [
    ["Status", ORGANIZATION_STATUS_LABELS[organization.status]],
    ["Plan", organization.trialEndsAt ? `${PLAN_NAMES[organization.plan]} trial, ends ${formatDay(organization.trialEndsAt)}` : PLAN_NAMES[organization.plan]],
    ["Business type", BUSINESS_TYPES.find((type) => type.value === organization.businessType)?.label ?? organization.businessType],
    ["Currency", organization.currency],
    ["Time zone", organization.timezone],
    ["Brand color", organization.brandColor],
    ["Created", formatDay(organization.createdAt)],
    ["Organization ID", organization.id],
  ];
  const totals: [string, number][] = [
    ["Members", totalMembers],
    ["Products", counts.products],
    ["Warehouses", counts.warehouses],
    ["Sales orders", counts.salesOrders],
  ];

  return (
    <>
      <Link href={BASE} className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Organizations
      </Link>
      <DashboardPageHeader title={organization.name} description={organization.email}>
        <OrganizationStatusButton id={organization.id} name={organization.name} status={organization.status} />
      </DashboardPageHeader>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-line p-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="type-large font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6 text-sm">
        <h2 className="font-bold">Settings</h2>
        <dl className="mt-2 grid gap-x-6 gap-y-3 border-y border-line py-3 sm:grid-cols-2 lg:grid-cols-4">
          {settings.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted">{label}</dt>
              <dd className={`font-bold wrap-anywhere ${label === "Status" && organization.status === "SUSPENDED" ? "text-danger" : ""}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-6 text-sm">
        <h2 className="font-bold">Subscription</h2>
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
          {limits.map(({ label, used, limit }) => (
            <li key={label}>
              <span className="text-muted">{label}: </span>
              <span className={`font-bold tabular-nums ${limit !== null && used > limit ? "text-danger" : ""}`}>
                {used} of {limit ?? "unlimited"}
              </span>
            </li>
          ))}
        </ul>
        <PlanForm key={`${organization.plan}${organization.trialEndsAt}`} id={organization.id} name={organization.name} plan={organization.plan} onTrial={Boolean(organization.trialEndsAt)} />
      </section>

      <section className="mt-6 flex flex-col text-sm">
        <h2 className="font-bold">Members</h2>
        {members.length === 0 ? (
          <EmptyList icon={Users} title="No members" text="Nobody belongs to this organization." />
        ) : (
          <table className="mt-2 w-full text-left">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Name
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Role
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Joined
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">{member.name}</p>
                    <p className="break-all text-muted">{member.email}</p>
                  </td>
                  <td className={CELL}>
                    {ROLE_LABELS[member.role]}
                    {member.status === "DISABLED" && <span className="block font-bold text-danger">Disabled</span>}
                  </td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{formatDay(member.joinedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <ListFooter total={totalMembers} page={page} pages={pages} noun="member" filter={filter} base={path} />
      </section>

      <section className="mt-6 flex flex-col text-sm">
        <h2 className="font-bold">Plan payments</h2>
        {payments.length === 0 ? (
          <EmptyList icon={CreditCard} title="No plan payments" text="This organization has not paid for a plan." />
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0">
                  <p className="font-bold">{PLAN_NAMES[payment.plan]} plan</p>
                  <p className="wrap-anywhere text-muted">
                    Paid by {payment.paidBy} · {formatDay(payment.paidAt)}
                  </p>
                </div>
                <p className="font-bold tabular-nums">{money(payment.amount, payment.currency)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
