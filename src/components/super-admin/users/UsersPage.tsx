import Link from "next/link";
import { Users } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { formatDay } from "@/lib/stock";
import { USER_FILTER, type AccountList, type AccountRow } from "@/lib/super-admin/users";

const BADGE = "inline-block rounded-full px-2 py-0.5 font-bold";
const BASE = "/super-admin/users";

const VERIFIED_OPTIONS = [
  { value: "all", label: "All accounts" },
  { value: "yes", label: "Verified" },
  { value: "no", label: "Not verified" },
];

const Verified = ({ verified }: { verified: boolean }) =>
  verified ? <span className={`${BADGE} bg-green-100 text-green`}>Verified</span> : <span className={`${BADGE} bg-danger-100 text-danger`}>Not verified</span>;

const Memberships = ({ memberships }: { memberships: AccountRow["memberships"] }) =>
  memberships.length === 0 ? (
    <span className="text-muted">No organization</span>
  ) : (
    <ul>
      {memberships.map(({ organizationId, organization, role, disabled }) => (
        <li key={organizationId}>
          {organization}
          <span className="text-muted">
            {" "}
            · {ROLE_LABELS[role]}
            {disabled && " · Disabled"}
          </span>
        </li>
      ))}
    </ul>
  );

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperAdmin();
  const filter = readFilter(USER_FILTER, searchParams);
  const { users, total, page, pages } = await serverFetch<AccountList>(`/api/super-admin/users${listQuery(filter)}`);
  const isFiltered = Boolean(filter.q || (filter.verified && filter.verified !== "all"));

  return (
    <>
      <DashboardPageHeader title="Users" description="Every account on Inventra, and the organization it belongs to." />

      <div className="mt-4">
        <ListFilters
          filter={filter}
          label="Search users"
          placeholder="Search name or email"
          selects={[{ name: "verified", label: "Email verification", options: VERIFIED_OPTIONS }]}
        />
      </div>

      {users.length === 0 ? (
        <EmptyList icon={Users} title={isFiltered ? "No users match" : "No users yet"} text={isFiltered ? "Try another word, or clear the filters." : "Accounts appear here once people register."}>
          {isFiltered && <ClearFilters href={BASE} />}
        </EmptyList>
      ) : (
        <div className="mt-4 flex-1 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Name" column="name" filter={filter} base={BASE} />
                <SortHeader label="Email" column="email" filter={filter} base={BASE} className="max-md:hidden" />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Status
                </th>
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Organization and role
                </th>
                <SortHeader label="Joined" column="joined" filter={filter} base={BASE} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={`${CELL} wrap-anywhere`}>
                    <Link href={`${BASE}/${user.id}`} className="font-bold text-green hover:underline">
                      {user.name}
                    </Link>
                    {user.disabled && <span className={`${BADGE} ml-2 bg-danger-100 text-danger`}>Disabled</span>}
                    {user.superAdmin && <span className={`${BADGE} ml-2 bg-yellow`}>Super Admin</span>}
                    <div className="md:hidden">
                      <p className="text-muted">{user.email}</p>
                      <p className="my-1">
                        <Verified verified={user.verified} />
                      </p>
                      <Memberships memberships={user.memberships} />
                    </div>
                  </td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>{user.email}</td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>
                    <Verified verified={user.verified} />
                  </td>
                  <td className={`${CELL} wrap-anywhere max-md:hidden`}>
                    <Memberships memberships={user.memberships} />
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>{formatDay(user.joinedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ListFooter total={total} page={page} pages={pages} noun="user" filter={filter} base={BASE} />
    </>
  );
}
