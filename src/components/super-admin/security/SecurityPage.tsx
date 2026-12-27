import { ShieldCheck } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ListFilters from "@/components/dashboard/list/ListFilters";
import { CELL, ClearFilters, EmptyList, ListFooter } from "@/components/dashboard/list/ListPieces";
import { serverFetch } from "@/lib/core/server";
import { requireSuperAdmin } from "@/lib/core/super-admin";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { SECURITY_FILTER, type FailedLoginList } from "@/lib/super-admin/security";

const BASE = "/super-admin/security";
const formatWhen = (iso: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

export default async function SecurityPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperAdmin();
  const filter = readFilter(SECURITY_FILTER, searchParams);
  const { attempts, lastDay, total, page, pages } = await serverFetch<FailedLoginList>(`/api${BASE}${listQuery(filter)}`);

  return (
    <>
      <DashboardPageHeader title="Security" description="Sign-ins refused for a wrong email or password. Times are in UTC.">
        <p className="text-sm font-bold">{lastDay} in the last 24 hours</p>
      </DashboardPageHeader>

      <section aria-label="Failed sign-ins" className="mt-6 flex flex-1 flex-col gap-3">
        <ListFilters filter={filter} label="Search failed sign-ins" placeholder="Search email or address" selects={[]} />
        {attempts.length === 0 ? (
          <EmptyList icon={ShieldCheck} title={filter.q ? "Nothing matches" : "No failed sign-ins"} text={filter.q ? "Try another word, or clear the search." : "Refused attempts will appear here."}>
            {filter.q && <ClearFilters href={BASE} />}
          </EmptyList>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className={`${CELL} font-semibold`}>Email tried</th>
                <th scope="col" className={`${CELL} font-semibold max-sm:hidden`}>Address</th>
                <th scope="col" className={`${CELL} font-semibold`}>When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {attempts.map((item) => (
                <tr key={item.id}>
                  <td className={`${CELL} break-all`}>{item.email}</td>
                  <td className={`${CELL} max-sm:hidden`}>{item.ip ?? "Unknown"}</td>
                  <td className={CELL}>{formatWhen(item.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <ListFooter total={total} page={page} pages={pages} noun="attempt" filter={filter} base={BASE} />
      </section>
    </>
  );
}
