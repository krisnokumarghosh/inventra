import Link from "next/link";
import { Building2 } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { PLANS, PLAN_NAMES } from "@/lib/billing";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { formatDay } from "@/lib/stock";
import { ORGANIZATION_FILTER, ORGANIZATION_STATUS_LABELS, type OrganizationList } from "@/lib/super-admin/organizations";

const BASE = "/super-admin/organizations";
const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(ORGANIZATION_STATUS_LABELS).map(([value, label]) => ({ value, label }))];
const PLAN_OPTIONS = [{ value: "all", label: "All plans" }, ...PLANS.map((plan) => ({ value: plan, label: PLAN_NAMES[plan] }))];

export default async function OrganizationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperAdmin();
  const filter = readFilter(ORGANIZATION_FILTER, searchParams);
  const { organizations, total, page, pages } = await serverFetch<OrganizationList>(`/api/super-admin/organizations${listQuery(filter)}`);
  const isFiltered = Boolean(filter.q || filter.status || filter.plan);

  return (
    <>
      <DashboardPageHeader title="Organizations" description="Every business on Inventra." />

      <section aria-label="Organization list" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search organizations"
          placeholder="Search name or business email"
          selects={[
            { name: "status", label: "Status", options: STATUSES },
            { name: "plan", label: "Plan", options: PLAN_OPTIONS },
          ]}
        />

        {organizations.length === 0 ? (
          <EmptyList
            icon={Building2}
            title={isFiltered ? "No organizations match" : "No organizations yet"}
            text={isFiltered ? "Try another word, or clear the filters." : "Organizations appear here once a business signs up."}
          >
            {isFiltered && <ClearFilters href={BASE} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Organization" column="name" filter={filter} base={BASE} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Plan
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
                <SortHeader label="Members" column="members" filter={filter} base={BASE} className="text-right max-md:hidden" />
                <SortHeader label="Created" column="created" filter={filter} base={BASE} className="max-md:hidden" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {organizations.map((organization) => (
                <tr key={organization.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <Link href={`${BASE}/${organization.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                      {organization.name}
                    </Link>
                    <p className="break-all text-muted">{organization.email}</p>
                    <p className="text-muted md:hidden">
                      {PLAN_NAMES[organization.plan]} · {organization.members} {organization.members === 1 ? "member" : "members"} · {formatDay(organization.createdAt)}
                    </p>
                  </td>
                  <td className={`${CELL} max-md:hidden`}>{PLAN_NAMES[organization.plan]}</td>
                  <td className={`${CELL} ${organization.status === "SUSPENDED" ? "font-bold text-danger" : ""}`}>{ORGANIZATION_STATUS_LABELS[organization.status]}</td>
                  <td className={`${CELL} text-right tabular-nums max-md:hidden`}>{organization.members}</td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{formatDay(organization.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="organization" filter={filter} base={BASE} />
      </section>
    </>
  );
}
