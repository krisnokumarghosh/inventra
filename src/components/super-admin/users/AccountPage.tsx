import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import AccountActions from "@/components/super-admin/users/AccountActions";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { formatDay } from "@/lib/stock";
import type { AccountDetails } from "@/lib/super-admin/account";

const formatWhen = (iso: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="mt-6 text-sm">
      <h2 className="font-bold">{title}</h2>
      {children.length === 0 ? <p className="mt-2 text-muted">{empty}</p> : <ul className="mt-2 divide-y divide-line border-y border-line">{children}</ul>}
    </section>
  );
}

const Row = ({ main, side }: { main: ReactNode; side: ReactNode }) => (
  <li className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
    <span className="min-w-0 wrap-anywhere">{main}</span>
    <span className="text-muted">{side}</span>
  </li>
);

export default async function AccountPage({ id }: { id: string }) {
  await requireSuperAdmin();
  const { account, memberships, sessions, failedLogins, activity } = await serverFetch<AccountDetails>(`/api/super-admin/users/${encodeURIComponent(id)}`);
  const state = [account.superAdmin && "Super Admin", account.disabled && "Disabled", account.verified ? "Email verified" : "Email not verified", `Joined ${formatDay(account.joinedAt)}`].filter(Boolean).join(" · ");

  return (
    <>
      <Link href="/super-admin/users" className="mb-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-green hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Users
      </Link>
      <DashboardPageHeader title={account.name} description={account.email}>
        {!account.superAdmin && <AccountActions id={account.id} name={account.name} disabled={account.disabled} />}
      </DashboardPageHeader>
      <p className={`mt-4 text-sm font-bold ${account.disabled ? "text-danger" : ""}`}>{state}</p>

      <Section title="Organization" empty="Belongs to no organization.">
        {memberships.map((item) => (
          <Row
            key={item.organizationId}
            main={
              <Link href={`/super-admin/organizations/${item.organizationId}`} className="font-bold text-green hover:underline">
                {item.organization}
              </Link>
            }
            side={`${ROLE_LABELS[item.role]}${item.disabled ? " · Disabled" : ""}`}
          />
        ))}
      </Section>
      <Section title="Signed-in devices" empty="Not signed in anywhere.">
        {sessions.map((item) => (
          <Row key={item.id} main={item.device ?? "Unknown device"} side={`${item.ip || "Unknown address"} · since ${formatWhen(item.since)} UTC`} />
        ))}
      </Section>
      <Section title="Recent failed sign-ins" empty="None recorded.">
        {failedLogins.map((item) => (
          <Row key={item.id} main={item.ip ?? "Unknown address"} side={`${formatWhen(item.at)} UTC`} />
        ))}
      </Section>
      <Section title="Recent activity" empty="Nothing recorded.">
        {activity.map((item) => (
          <Row
            key={item.id}
            main={
              <>
                {item.summary}
                {!item.success && <span className="font-bold text-danger"> · Refused</span>}
              </>
            }
            side={`${item.organization ? `${item.organization} · ` : ""}${formatWhen(item.at)} UTC`}
          />
        ))}
      </Section>
    </>
  );
}
