import { Users } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import CustomRoles from "@/components/dashboard/members/CustomRoles";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { InvitationActions, InviteButton, JoinRequestActions, MemberRowActions } from "@/components/dashboard/members/MemberActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { ROLE_LABELS, dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { MEMBER_FILTER, type MemberList } from "@/lib/member";

const ROLES = [{ value: "all", label: "All roles" }, ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))];
const STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DISABLED", label: "Disabled" },
];

export default async function MembersPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(MEMBER_FILTER, searchParams);
  const { members, invitations, requests, customRoles, canUseCustomRoles, used, limit, total, page, pages } = await serverFetch<MemberList>(`/api/members${listQuery(filter)}`);

  const base = dashboardPath(role, "members");
  const dates = await organizationDates(organization.timezone);
  const filtered = Boolean(filter.q || filter.role || filter.status);

  return (
    <>
      <DashboardPageHeader title="Members" description={limit ? `${used} of ${limit} users on your plan.` : "Your team and their roles."}>
        <InviteButton actor={role} />
      </DashboardPageHeader>

      {requests.length > 0 && (
        <section className="mt-6 text-sm">
          <h2 className="font-bold">Asking to join ({requests.length})</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {requests.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <div className="min-w-0">
                  <p className="font-bold wrap-anywhere">{request.name}</p>
                  <p className="break-all text-muted">
                    {request.email} · wants to be {ROLE_LABELS[request.role]} · {dates.dayOf(request.askedAt)}
                  </p>
                </div>
                {request.canManage ? <JoinRequestActions id={request.id} name={request.name} role={request.role} /> : <p className="text-muted">Only the owner can decide</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {invitations.length > 0 && (
        <section className="mt-6 text-sm">
          <h2 className="font-bold">Waiting to join ({invitations.length})</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <div className="min-w-0">
                  <p className="font-bold break-all">{invitation.email}</p>
                  <p className={invitation.expired ? "text-danger" : "text-muted"}>
                    {ROLE_LABELS[invitation.role]} · {invitation.expired ? "expired" : "until"} {dates.dayOf(invitation.expiresAt)}
                  </p>
                </div>
                {invitation.canManage && <InvitationActions id={invitation.id} email={invitation.email} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <CustomRoles actor={role} roles={customRoles} allowed={canUseCustomRoles} />

      <section aria-label="Member list" className="mt-6 flex flex-1 flex-col">
        <ListFilters
          filter={filter}
          label="Search members"
          placeholder="Search name or email"
          selects={[
            { name: "role", label: "Role", options: ROLES },
            { name: "status", label: "Status", options: STATUSES },
          ]}
        />

        {members.length === 0 ? (
          <EmptyList icon={Users} title="No member matches" text="Try another word, or clear the filters.">
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Name" column="name" filter={filter} base={base} />
                <SortHeader label="Role" column="role" filter={filter} base={base} />
                <SortHeader label="Joined" column="joined" filter={filter} base={base} className="max-md:hidden" />
                <th scope="col" className={CELL}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">
                      {member.name}
                      {member.isYou && <span className="font-medium text-muted"> (you)</span>}
                    </p>
                    <p className="break-all text-muted">{member.email}</p>
                  </td>
                  <td className={CELL}>
                    {member.customRole?.name ?? ROLE_LABELS[member.role]}
                    {member.customRole && <span className="block text-muted">{ROLE_LABELS[member.role]}, with limits</span>}
                    {member.status === "DISABLED" && <span className="block font-bold text-danger">Disabled</span>}
                  </td>
                  <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{dates.dayOf(member.joinedAt)}</td>
                  <td className={CELL}>{member.canManage && <MemberRowActions actor={role} member={member} customRoles={customRoles} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="member" filter={filter} base={base} />
      </section>
    </>
  );
}
