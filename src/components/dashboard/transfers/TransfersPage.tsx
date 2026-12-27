import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { NewTransfer } from "@/components/dashboard/transfers/TransferActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { TRANSFER_FILTER, TRANSFER_STATUS, canMoveStock, transferCode, type TransferList } from "@/lib/transfer";

const STATUSES = [{ value: "all", label: "All statuses" }, ...Object.entries(TRANSFER_STATUS).map(([value, { label }]) => ({ value, label }))];

export default async function TransfersPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(TRANSFER_FILTER, searchParams);
  const { transfers, total, page, pages } = await serverFetch<TransferList>(`/api/transfers${listQuery(filter)}`);

  const base = dashboardPath(role, "transfers");
  const canMove = canMoveStock(role);
  const filtered = Boolean(filter.q || filter.status);
  const { dayOf } = await organizationDates(organization.timezone);

  return (
    <>
      <DashboardPageHeader title="Transfers" description="Stock moving between warehouses.">
        {canMove && <NewTransfer base={base} />}
      </DashboardPageHeader>

      <section aria-label="Transfer list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search transfers" placeholder="Search warehouse or number" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {transfers.length === 0 ? (
          <EmptyList
            icon={ArrowLeftRight}
            title={filtered ? "No transfer matches" : "No transfers yet"}
            text={filtered ? "Try another word, or clear the filters." : canMove ? "Use “New transfer” to move stock between warehouses." : "Transfers appear here once your team makes one."}
          >
            {filtered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Transfer" column="number" filter={filter} base={base} />
                <SortHeader label="From" column="from" filter={filter} base={base} />
                <SortHeader label="To" column="to" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Requested
                </th>
                <th scope="col" className={`${CELL} font-semibold`}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {transfers.map((transfer) => {
                const status = TRANSFER_STATUS[transfer.status];
                return (
                  <tr key={transfer.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={`${CELL} whitespace-nowrap`}>
                      <Link href={`${base}/${transfer.id}`} className="font-bold text-green underline">
                        {transferCode(transfer.number)}
                      </Link>
                      <p className="text-muted">
                        {transfer.products} {transfer.products === 1 ? "product" : "products"}
                      </p>
                    </td>
                    <td className={`${CELL} wrap-anywhere`}>{transfer.from}</td>
                    <td className={`${CELL} wrap-anywhere`}>{transfer.to}</td>
                    <td className={`${CELL} whitespace-nowrap max-md:hidden`}>{dayOf(transfer.createdAt)}</td>
                    <td className={CELL}>
                      <span className={`inline-block rounded-full px-2 py-0.5 font-bold ${status.className}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="transfer" filter={filter} base={base} />
      </section>
    </>
  );
}
