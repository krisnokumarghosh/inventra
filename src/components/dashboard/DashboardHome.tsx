import Link from "next/link";
import { CircleCheck, TrendingUp, TriangleAlert } from "lucide-react";
import ActivityChart from "@/components/dashboard/home/ActivityChart";
import HomeFilters from "@/components/dashboard/home/HomeFilters";
import StockTabs from "@/components/dashboard/home/StockTabs";
import type { MemberRole } from "@/generated/prisma/enums";
import { serverFetch } from "@/lib/core/server";
import { requireRole } from "@/lib/core/session";
import { dashboardPath } from "@/lib/dashboard-menu";
import { formatDay } from "@/lib/date";
import { listQuery, readFilter, type SearchParams } from "@/lib/list";
import { type Overview } from "@/lib/overview";
import type { DisplaySettings } from "@/lib/settings";
import { EXPIRY_WARNING_DAYS, todayIn, type StockList } from "@/lib/stock";

const ROWS = 6;

const FILTER = ["from", "to", "warehouse"] as const;

/** Home page of one role. Anyone with a different role is turned away. */
export default async function DashboardHome({ role, searchParams }: { role: MemberRole; searchParams: SearchParams }) {
  const { organization } = await requireRole(role);
  const [overview, { dateFormat }] = await Promise.all([
    serverFetch<Overview>(`/api/overview${listQuery(readFilter(FILTER, searchParams))}`),
    serverFetch<DisplaySettings>("/api/settings/display"),
  ]);
  // The warehouse the overview accepted, not whatever was in the address.
  const { warehouse, from, to } = overview;
  const stockList = (level: string) => serverFetch<StockList>(`/api/stock${listQuery({ level, warehouse })}`);
  const [all, low, out, expiring] = await Promise.all([stockList(""), stockList("low"), stockList("out"), stockList("expiring")]);

  const stock = dashboardPath(role, "stock");
  const share = (count: number) => (count > 0 && all.total > 0 ? `${Math.max(1, Math.round((count / all.total) * 100))}% of products` : undefined);
  const period = `${formatDay(from, dateFormat)} to ${formatDay(to, dateFormat)}`;

  const cards = [
    {
      label: "Active products",
      value: overview.products,
      href: dashboardPath(role, "products"),
      badge: overview.newProducts > 0 ? `${overview.newProducts} new` : undefined,
      Icon: overview.newProducts > 0 ? TrendingUp : null,
      title: overview.newProducts > 0 ? "Your list is growing" : "No new products in this period",
      text: `Added ${period}: ${overview.newProducts}`,
    },
    {
      label: "Running low",
      value: low.total,
      href: `${stock}${listQuery({ level: "low", warehouse })}`,
      badge: share(low.total),
      Icon: low.total > 0 ? TriangleAlert : CircleCheck,
      title: low.total > 0 ? "Order more soon" : "Nothing is running low",
      text: "At or under their minimum stock",
    },
    {
      label: "Out of stock",
      value: out.total,
      href: `${stock}${listQuery({ level: "out", warehouse })}`,
      badge: share(out.total),
      Icon: out.total > 0 ? TriangleAlert : CircleCheck,
      title: out.total > 0 ? "Cannot be sold now" : "Nothing is out of stock",
      text: "Nothing available in any warehouse",
    },
    {
      label: "Expiring soon",
      value: expiring.total,
      href: `${stock}${listQuery({ level: "expiring", warehouse })}`,
      badge: share(expiring.total),
      Icon: expiring.total > 0 ? TriangleAlert : CircleCheck,
      title: expiring.total > 0 ? "Sell these first" : "Nothing expires soon",
      text: `Within the next ${EXPIRY_WARNING_DAYS} days`,
    },
  ];

  const rows = (list: StockList) => list.items.slice(0, ROWS);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Dashboard</h1>

      <div>
        <HomeFilters key={warehouse} from={from} to={to} today={todayIn(organization.timezone)} warehouse={warehouse} warehouses={overview.warehouses} />
        <p className="mt-2 text-sm text-muted">
          The period applies to new products and stock activity. Stock numbers are as of now.
          {warehouse && " Low, out and expiring are judged across all warehouses, for products kept in this one. Quantities in the table are for this warehouse."}
        </p>
      </div>

      <ul className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:gap-3">
        {cards.map(({ label, value, href, badge, Icon, title, text }) => (
          <li key={label}>
            <Link
              href={href}
              className="group flex h-full flex-col rounded-xl border border-line bg-linear-to-t from-green-50 to-surface p-4 shadow-xs transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-green hover:shadow-md"
            >
              <span className="flex min-h-6 items-center justify-between gap-2 text-sm text-muted">
                {label}
                {badge && <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-ink shadow-2xs">{badge}</span>}
              </span>
              <span className="type-h3 mt-2 font-semibold tabular-nums">{value}</span>
              <span className="mt-4 flex items-center gap-1.5 text-sm font-bold">
                {title}
                {Icon && <Icon aria-hidden="true" className="size-4 text-green transition-transform duration-300 group-hover:scale-110" />}
              </span>
              <span className="text-sm text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <ActivityChart key={`${from}${to}${warehouse}`} from={from} to={to} activity={overview.activity} dateFormat={dateFormat} />

      <StockTabs
        base={stock}
        tabs={[
          { id: "all", label: "All stock", items: rows(all), empty: "No products yet. They show up here once your team adds them." },
          { id: "low", label: "Running low", count: low.total, items: rows(low), empty: "Nothing is running low." },
          { id: "out", label: "Out of stock", count: out.total, items: rows(out), empty: "Nothing is out of stock." },
          { id: "expiring", label: "Expiring soon", count: expiring.total, items: rows(expiring), empty: `Nothing expires within ${EXPIRY_WARNING_DAYS} days.` },
        ]}
      />
    </div>
  );
}
