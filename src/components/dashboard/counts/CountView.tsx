import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import CountSheet from "@/components/dashboard/counts/CountSheet";
import type { MemberRole } from "@/generated/prisma/enums";
import { canApproveStock } from "@/lib/adjustment";
import { organizationDates } from "@/lib/core/dates";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { COUNT_STATUS_LABELS, canCountStock, countCode, type CountDetails } from "@/lib/count";
import { dashboardPath } from "@/lib/dashboard-menu";

export default async function CountView({ role, id }: { role: MemberRole; id: string }) {
  const { organization } = await requireRole(role);
  const count = await serverFetch<CountDetails>(`/api/counts/${encodeURIComponent(id)}`);
  const { moment } = await organizationDates(organization.timezone);

  return (
    <>
      <Link href={dashboardPath(role, "counts")} className="mb-3 inline-flex items-center gap-1 self-start text-sm font-bold text-muted hover:text-ink">
        <ChevronLeft aria-hidden="true" className="size-4" /> All counts
      </Link>
      <DashboardPageHeader
        title={`${countCode(count.number)} · ${count.warehouse}`}
        description={`${COUNT_STATUS_LABELS[count.status]}. Started by ${count.createdBy}, ${moment(count.createdAt)}${count.closedAt ? `. Closed ${moment(count.closedAt)}` : ""}.`}
      />
      {/* A new status starts the sheet afresh with what the server now says. */}
      <CountSheet key={count.status} count={count} canCount={canCountStock(role)} canApprove={canApproveStock(role)} />
    </>
  );
}
