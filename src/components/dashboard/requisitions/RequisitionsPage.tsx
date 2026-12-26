import Link from "next/link";
import { ClipboardList } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { NewRequisition } from "@/components/dashboard/requisitions/RequisitionActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { REQUEST_FILTER, REQUEST_STATUS, canCreateRequests, requestCode, type RequestList } from "@/lib/purchase-request";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(REQUEST_STATUS).map(([value, { label }]) => ({ value, label }))];

/** The day of an instant in the organization's time zone. */
const dayIn = (iso: string, timeZone: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone }).format(new Date(iso));

/** Every request of the organization, with search, a status filter and pages. */
export default async function RequisitionsPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(REQUEST_FILTER, searchParams);
  const { requests, total, page, pages } = await serverFetch<RequestList>(`/api/purchase-requests${listQuery(filter)}`);

  const canCreate = canCreateRequests(role);
  const base = dashboardPath(role, "requisitions");
  const isFiltered = Boolean(filter.q || filter.status);

  return (
    <>
      <DashboardPageHeader title="Purchase requests" description="What your team has asked to buy. An owner or admin approves each one.">
        {canCreate && <NewRequisition base={base} />}
      </DashboardPageHeader>

      <section aria-label="Request list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search requests" placeholder="Search requester, note or request number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {requests.length === 0 ? (
          <EmptyList
            icon={ClipboardList}
            title={isFiltered ? "No requests match" : "No purchase requests yet"}
            text={isFiltered ? "Try another word, or clear the filters." : canCreate ? "Use “New request” to ask for products to be bought." : "Requests appear here once your team creates them."}
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Request" column="number" filter={filter} base={base} />
                <SortHeader label="Requested by" column="requester" filter={filter} base={base} className="max-md:hidden" />
                <SortHeader label="Created" column="created" filter={filter} base={base} className="max-md:hidden" />
                <SortHeader label="Status" column="status" filter={filter} base={base} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {requests.map((request) => {
                const status = REQUEST_STATUS[request.status];
                return (
                  <tr key={request.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <Link href={`${base}/${request.id}`} className="font-bold whitespace-nowrap hover:text-green hover:underline">
                        {requestCode(request.number)}
                      </Link>
                      <p className="text-muted">
                        {request.lines} {request.lines === 1 ? "product" : "products"}
                      </p>
                      <p className="wrap-anywhere md:hidden">{request.requester}</p>
                    </td>
                    <td className={`${CELL} wrap-anywhere max-md:hidden`}>{request.requester}</td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{dayIn(request.createdAt, organization.timezone)}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="request" filter={filter} base={base} />
      </section>
    </>
  );
}
