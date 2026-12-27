import Link from "next/link";
import { Warehouse as WarehouseIcon } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { AddWarehouse, WarehouseActions } from "@/components/dashboard/warehouses/WarehouseActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { WAREHOUSE_FILTER, WAREHOUSE_LIMITS, canEditWarehouses, limitMessage, type WarehouseList } from "@/lib/warehouse";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All warehouses" },
];

export default async function WarehousesPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const filter = readFilter(WAREHOUSE_FILTER, searchParams);
  const { warehouses, total, page, pages, activeCount } = await serverFetch<WarehouseList>(`/api/warehouses${listQuery(filter)}`);

  const canEdit = canEditWarehouses(role);
  const base = dashboardPath(role, "warehouses");
  const stock = dashboardPath(role, "stock");
  const isFiltered = Boolean(filter.q || filter.status);
  const limit = WAREHOUSE_LIMITS[organization.plan];
  const isFull = activeCount >= limit;

  return (
    <>
      <DashboardPageHeader title="Warehouses" description={limit === Infinity ? "The places where you keep your stock." : `${activeCount} of ${limit} used on your plan.`}>
        {canEdit && <AddWarehouse limitText={isFull ? limitMessage(organization.plan) : undefined} />}
      </DashboardPageHeader>

      <section aria-label="Warehouse list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search warehouses" placeholder="Search name or address" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {warehouses.length === 0 ? (
          <EmptyList
            icon={WarehouseIcon}
            title={isFiltered ? "No warehouses match" : "No warehouses yet"}
            text={
              isFiltered
                ? "Try another word, or clear the filters."
                : canEdit
                  ? "Add the first place where you keep stock. A shop or a storeroom counts too."
                  : "Warehouses appear here once an owner, admin or warehouse manager adds them."
            }
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Warehouse" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} text-right font-semibold`}>
                  Products
                </th>
                {canEdit && (
                  <th scope="col" className={CELL}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {warehouses.map((warehouse) => (
                <tr key={warehouse.id} className="transition-colors duration-300 hover:bg-green-50/60">
                  <td className={CELL}>
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-green-50 text-green">
                        <WarehouseIcon className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <Link href={`${stock}?warehouse=${warehouse.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                          {warehouse.name}
                        </Link>
                        <p className="wrap-anywhere text-muted">{warehouse.address ?? "No address"}</p>
                        <Link href={`${base}/${warehouse.id}`} className="font-bold text-green underline">
                          Bins and places<span className="sr-only"> in {warehouse.name}</span>
                        </Link>
                        {warehouse.status === "ARCHIVED" && <span className="mt-0.5 inline-block rounded-full bg-mist px-2 py-0.5 font-bold">Archived</span>}
                      </div>
                    </div>
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>{warehouse.productCount}</td>
                  {canEdit && (
                    <td className={`${CELL} w-px`}>
                      <WarehouseActions warehouse={warehouse} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="warehouse" filter={filter} base={base} />
      </section>
    </>
  );
}
