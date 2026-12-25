import Link from "next/link";
import { Handshake } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter, SortHeader } from "@/components/dashboard/list/ListPieces";
import { AddSupplier, SupplierActions } from "@/components/dashboard/suppliers/SupplierActions";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { SUPPLIER_FILTER, canEditSuppliers, deliveryText, type SupplierList } from "@/lib/supplier";

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All suppliers" },
];

export default async function SuppliersPage({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  await requireRole(role);
  const filter = readFilter(SUPPLIER_FILTER, searchParams);
  const { suppliers, total, page, pages } = await serverFetch<SupplierList>(`/api/suppliers${listQuery(filter)}`);

  const canEdit = canEditSuppliers(role);
  const base = dashboardPath(role, "suppliers");
  const isFiltered = Boolean(filter.q || filter.status);

  return (
    <>
      <DashboardPageHeader title="Suppliers" description="Who you buy from, and what they charge.">
        {canEdit && <AddSupplier />}
      </DashboardPageHeader>

      <section aria-label="Supplier list" className="mt-6 flex flex-1 flex-col">
        <ListFilters filter={filter} label="Search suppliers" placeholder="Search name or product" selects={[{ name: "status", label: "Status", options: STATUSES }]} />

        {suppliers.length === 0 ? (
          <EmptyList
            icon={Handshake}
            title={isFiltered ? "No suppliers match" : "No suppliers yet"}
            text={
              isFiltered
                ? "Try another word, or clear the filters."
                : canEdit
                  ? "Add the first business you buy from. After that you can list what they sell."
                  : "Suppliers appear here once an owner, admin or procurement officer adds them."
            }
          >
            {isFiltered && <ClearFilters href={base} />}
          </EmptyList>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <SortHeader label="Supplier" column="name" filter={filter} base={base} />
                <th scope="col" className={`${CELL} font-semibold max-md:hidden`}>
                  Contact
                </th>
                <SortHeader label="Delivery" column="delivery" filter={filter} base={base} />
                <th scope="col" className={`${CELL} text-right font-semibold max-md:hidden`}>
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
              {suppliers.map((supplier) => {
                const contact = (
                  <>
                    {supplier.phone && (
                      <a href={`tel:${supplier.phone.replace(/[^\d+]/g, "")}`} className="block w-fit hover:text-green hover:underline">
                        {supplier.phone}
                      </a>
                    )}
                    {supplier.email && (
                      <a href={`mailto:${supplier.email}`} className="block w-fit wrap-anywhere text-muted hover:text-green hover:underline">
                        {supplier.email}
                      </a>
                    )}
                  </>
                );
                return (
                  <tr key={supplier.id} className="transition-colors duration-300 hover:bg-green-50/60">
                    <td className={CELL}>
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-green-50 text-green max-md:hidden">
                          <Handshake className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <Link href={`${base}/${supplier.id}`} className="font-bold wrap-anywhere hover:text-green hover:underline">
                            {supplier.name}
                          </Link>
                          <p className="wrap-anywhere text-muted">{supplier.contactName ?? "No contact person"}</p>
                          <div className="md:hidden">{contact}</div>
                          {supplier.status === "ARCHIVED" && <span className="mt-0.5 inline-block rounded-full bg-mist px-2 py-0.5 font-bold">Archived</span>}
                        </div>
                      </div>
                    </td>
                    <td className={`${CELL} max-md:hidden`}>{supplier.phone || supplier.email ? contact : <span className="text-muted">None</span>}</td>
                    <td className={`${CELL} whitespace-nowrap ${supplier.deliveryDays === null ? "text-muted" : ""}`}>{deliveryText(supplier.deliveryDays)}</td>
                    <td className={`${CELL} text-right tabular-nums max-md:hidden`}>{supplier.productCount}</td>
                    {canEdit && (
                      <td className={`${CELL} w-px`}>
                        <SupplierActions supplier={supplier} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <ListFooter total={total} page={page} pages={pages} noun="supplier" filter={filter} base={base} />
      </section>
    </>
  );
}
