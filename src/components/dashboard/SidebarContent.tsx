"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, type LucideIcon } from "lucide-react";
import SignOutButton from "@/components/authentication/SignOutButton";
import QuickAdd from "@/components/dashboard/QuickAdd";
import type { MemberRole } from "@/generated/prisma/enums";
import { ROLE_LABELS, dashboardPath, menuFor } from "@/lib/dashboard-menu";
import { textOnColor } from "@/lib/organization";

export type SidebarProps = {
  organization: { name: string; brandColor: string; logo?: string | null };
  role: MemberRole;
  customRole?: { name: string; hiddenSections: string[]; readOnly: boolean } | null;
  user: { name: string; email: string };
};

/** Organization on top, the role's own menu in the middle, the signed-in person at the bottom. */
export default function SidebarContent({ organization, role, customRole, user, onNavigate }: SidebarProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const home = dashboardPath(role);

  const link = (href: string, label: string, Icon: LucideIcon, active: boolean) => (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex h-8.5 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-300 max-lg:h-11 max-lg:text-base ${
        active ? "bg-yellow font-bold text-on-accent shadow-2xs" : "hover:bg-green-100"
      }`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );

  return (
    <>
<<<<<<< HEAD
      <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-line/70 bg-surface/80 p-2 shadow-2xs">
        <span
          aria-hidden="true"
          className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold uppercase shadow-2xs ${textOnColor(organization.brandColor)}`}
          style={{ backgroundColor: organization.brandColor }}
        >
          {organization.name.charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm leading-tight font-bold">{organization.name}</p>
          <p className="text-xs leading-tight text-muted">{ROLE_LABELS[role]}</p>
=======
      <div className="mb-3 flex items-center gap-2.5 px-2">
        {organization.logo ? (
          // The name is written right beside it, so the picture needs no words of its own.
          <Image src={organization.logo} alt="" width={32} height={32} unoptimized className="size-8 shrink-0 rounded-lg object-contain" />
        ) : (
          <span
            aria-hidden="true"
            className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold uppercase ${textOnColor(organization.brandColor)}`}
            style={{ backgroundColor: organization.brandColor }}
          >
            {organization.name.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm leading-tight font-bold">{organization.name}</p>
          <p className="text-sm leading-tight text-muted">{customRole?.name ?? ROLE_LABELS[role]}</p>
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
        </div>
      </div>

      <QuickAdd role={role} customRole={customRole} onNavigate={onNavigate} />

      <nav aria-label="Dashboard" className="-mx-1 mt-1 min-h-0 flex-1 scrollbar-none overflow-y-auto overscroll-contain px-1 py-1">
        {link(home, "Dashboard", LayoutDashboard, pathname === home)}
        {menuFor(role, customRole?.hiddenSections).map((group) => (
          <section key={group.label} aria-label={group.label} className="mt-4">
            <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-muted uppercase max-lg:text-xs">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const href = dashboardPath(role, item.slug);
                return <li key={item.slug}>{link(href, item.label, item.icon, pathname === href || pathname.startsWith(`${href}/`))}</li>;
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="mt-2 flex items-center gap-2.5 border-t border-line/70 px-2 pt-3">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-green-100 text-sm font-bold text-green uppercase">
          {user.name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-tight font-bold">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <SignOutButton iconOnly />
      </div>
    </>
  );
}
