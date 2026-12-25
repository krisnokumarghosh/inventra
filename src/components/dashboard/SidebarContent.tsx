"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, type LucideIcon } from "lucide-react";
import SignOutButton from "@/components/authentication/SignOutButton";
import type { MemberRole } from "@/generated/prisma/enums";
import { ROLE_LABELS, dashboardPath, menuFor } from "@/lib/dashboard-menu";
import { textOnColor } from "@/lib/organization";

export type SidebarProps = {
  organization: { name: string; brandColor: string };
  role: MemberRole;
  user: { name: string; email: string };
};

/** Organization on top, the role's own menu in the middle, the signed-in person at the bottom. */
export default function SidebarContent({ organization, role, user, onNavigate }: SidebarProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const home = dashboardPath(role);

  const link = (href: string, label: string, Icon: LucideIcon, active: boolean) => (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex h-8.5 items-center gap-2.5 rounded-lg px-3 text-sm max-lg:h-11 max-lg:text-base transition-colors duration-300 ${
        active ? "bg-yellow font-bold text-ink" : "text-white/85 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );

  return (
    <>
      <div className="flex items-center gap-2.5 rounded-xl bg-white p-2 text-ink">
        <span
          aria-hidden="true"
          className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold uppercase ${textOnColor(organization.brandColor)}`}
          style={{ backgroundColor: organization.brandColor }}
        >
          {organization.name.charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm leading-tight font-bold">{organization.name}</p>
          <p className="text-sm text-muted">{ROLE_LABELS[role]}</p>
        </div>
      </div>

      <nav aria-label="Dashboard" className="-mx-2 mt-3 min-h-0 flex-1 scrollbar-none overflow-y-auto overscroll-contain px-2 py-1">
        {link(home, "Dashboard", LayoutDashboard, pathname === home)}
        {menuFor(role).map((group) => (
          <section key={group.label} aria-label={group.label} className="mt-3.5">
            <p className="px-3 pb-1 text-sm text-white/70">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const href = dashboardPath(role, item.slug);
                return <li key={item.slug}>{link(href, item.label, item.icon, pathname === href || pathname.startsWith(`${href}/`))}</li>;
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="mt-2 flex items-center gap-2 border-t border-white/20 pt-3 pl-1">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-tight font-bold">{user.name}</p>
          <p className="truncate text-sm text-white/70">{user.email}</p>
        </div>
        <SignOutButton iconOnly />
      </div>
    </>
  );
}
