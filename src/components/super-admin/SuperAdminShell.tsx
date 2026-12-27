"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ChartColumn, CreditCard, History, LayoutDashboard, ShieldCheck, Users } from "lucide-react";
import SignOutButton from "@/components/authentication/SignOutButton";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Wordmark from "@/components/ui/Wordmark";

const ITEMS = [
  { href: "/super-admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/super-admin/organizations", label: "Organizations", Icon: Building2 },
  { href: "/super-admin/subscriptions", label: "Subscriptions", Icon: CreditCard },
  { href: "/super-admin/users", label: "Users", Icon: Users },
  { href: "/super-admin/usage", label: "Usage", Icon: ChartColumn },
  { href: "/super-admin/security", label: "Security", Icon: ShieldCheck },
  { href: "/super-admin/audit", label: "Audit history", Icon: History },
];

/** Menu on the left, or a scrolling row on top on smaller screens, and the page beside it. */
export default function SuperAdminShell({ user, children }: { user: { name: string; email: string }; children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-svh flex-1 bg-green-50 text-base max-lg:flex-col">
      <a href="#content" className="sr-only z-50 rounded-xl bg-yellow px-4 py-2 text-base font-bold focus:not-sr-only focus:absolute focus:top-6 focus:left-6">
        Skip to content
      </a>

      <aside className="flex shrink-0 flex-col py-3 pl-2 max-lg:px-3 lg:sticky lg:top-0 lg:h-svh lg:w-58">
        <Link href="/" aria-label="Inventra home" className="mt-1.5 mb-4 ml-2 block w-fit rounded-sm text-green">
          <Wordmark className="h-4" />
        </Link>
        <nav aria-label="Super Admin" className="min-h-0 overflow-x-auto p-1 lg:flex-1">
          <ul className="flex gap-0.5 lg:flex-col">
            {ITEMS.map(({ href, label, Icon }) => {
              const active = href === "/super-admin" ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-8 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-300 max-lg:h-11 ${active ? "bg-yellow font-bold" : "hover:bg-green-100"}`}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-2 flex items-center gap-2.5 px-2 pt-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm leading-tight font-bold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <ThemeToggle className="size-8 bg-transparent hover:bg-current/10 data-[hovered=true]:bg-current/10 max-lg:size-11" />
          <SignOutButton iconOnly />
        </div>
      </aside>

      <main id="content" className="flex min-w-0 flex-1 flex-col bg-paper p-5 max-lg:p-4 lg:m-2 lg:rounded-xl lg:border lg:border-line lg:shadow-xs">
        {children}
      </main>
    </div>
  );
}
