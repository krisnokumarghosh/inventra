import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import type { MemberRole } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/core/session";
import { ROLE_LABELS, findMenuItem } from "@/lib/dashboard-menu";

export function sectionMetadata(section: string): Metadata {
  const item = findMenuItem(section);
  return { title: `${item?.label ?? "Page not found"} — Inventra` };
}

/** Stands in for every menu item without a page of its own yet. A real folder such as dashboard/owner/products takes over from it. */
export default async function SectionPlaceholder({ role, section }: { role: MemberRole; section: string }) {
  await requireRole(role);
  const item = findMenuItem(section);
  if (!item) notFound();
  if (!item.roles.includes(role)) redirect("/unauthorized");

  const Icon = item.icon;

  return (
    <>
      <DashboardPageHeader title={item.label} description={item.description} />

      <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl bg-green-50 p-6 text-center">
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-yellow text-on-accent">
          <Icon className="size-5" />
        </span>
        <h2 className="mt-4 font-bold">This page is not built yet</h2>
        <p className="mt-5 text-sm text-muted">Roles that can open it</p>
        <ul className="mt-2 flex max-w-md flex-wrap justify-center gap-1.5">
          {item.roles.map((allowed) => (
            <li key={allowed} className="rounded-full border border-line/60 bg-surface px-3 py-1 text-sm font-bold text-green">
              {ROLE_LABELS[allowed]}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
