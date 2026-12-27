"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer } from "@heroui/react";
import { PanelLeft, X } from "lucide-react";
import SidebarContent, { type SidebarProps } from "@/components/dashboard/SidebarContent";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Wordmark from "@/components/ui/Wordmark";
import { findMenuItem, groupOf } from "@/lib/dashboard-menu";

const ICON_BUTTON = "size-8 min-w-0 cursor-pointer rounded-lg bg-transparent text-ink hover:bg-green-50 data-[hovered=true]:bg-green-50";

/** The logo, leading to the public homepage. */
const HomeLink = () => (
  <Link href="/" aria-label="Inventra home" className="ml-2 block w-fit rounded-sm text-green">
    <Wordmark className="h-4" />
  </Link>
);

/** Menu on the left, the page in a white panel beside it. On smaller screens the menu slides in from the side. */
export default function DashboardShell({ planLabel, children, ...props }: SidebarProps & { planLabel: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // "/dashboard/owner/products" gives "products".
  const section = usePathname().split("/")[3] ?? "";
  const item = findMenuItem(section);

  return (
    <div className="flex min-h-svh flex-1 bg-green-50 text-base transition-colors duration-300">
      <a href="#content" className="sr-only z-50 rounded-xl bg-yellow px-4 py-2 text-base font-bold text-on-accent focus:not-sr-only focus:absolute focus:top-6 focus:left-6">
        Skip to content
      </a>

      {!collapsed && (
        <aside id="sidebar" className="sticky top-0 flex h-svh w-58 shrink-0 flex-col py-3 pl-2 max-lg:hidden">
          <div className="mt-1.5 mb-4">
            <HomeLink />
          </div>
          <SidebarContent {...props} />
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-paper transition-colors duration-300 lg:m-2 lg:rounded-xl lg:border lg:border-line lg:shadow-xs">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-5 max-lg:sticky max-lg:top-0 max-lg:z-40 max-lg:h-14 max-lg:bg-paper/90 max-lg:px-4 max-lg:backdrop-blur-md">
          <Button
            isIconOnly
            aria-label={collapsed ? "Show menu" : "Hide menu"}
            aria-expanded={!collapsed}
            aria-controls={collapsed ? undefined : "sidebar"}
            onPress={() => setCollapsed(!collapsed)}
            className={`${ICON_BUTTON} -ml-2 max-lg:hidden`}
          >
            <PanelLeft aria-hidden="true" className="size-4" />
          </Button>
          <Button isIconOnly aria-label="Open menu" onPress={() => setDrawerOpen(true)} className={`${ICON_BUTTON} -ml-2 size-11 lg:hidden`}>
            <PanelLeft aria-hidden="true" className="size-5" />
          </Button>
          <span aria-hidden="true" className="mr-2 h-4 w-px bg-line" />
          <p className="min-w-0 truncate text-sm font-bold">
            {item && <span className="font-medium text-muted">{groupOf(section)} / </span>}
            {item?.label ?? "Dashboard"}
          </p>
<<<<<<< HEAD
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-bold shadow-2xs">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-green-text" />
              {planLabel} plan
            </span>
            <ThemeToggle variant="compact" />
          </div>
=======
          <span className="ml-auto shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-bold">{planLabel} plan</span>
          <ThemeToggle className="size-8 max-lg:size-11" />
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
        </header>
        <main id="content" className="flex min-w-0 flex-1 flex-col p-5 max-lg:p-4">
          {children}
        </main>
      </div>

      <Drawer.Backdrop isOpen={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Content placement="left">
          <Drawer.Dialog aria-label="Dashboard menu" className="w-72 rounded-r-2xl! bg-green-50 p-4 font-medium text-ink">
            <div className="mb-4 flex items-center justify-between">
              <HomeLink />
              <Button isIconOnly aria-label="Close menu" onPress={() => setDrawerOpen(false)} className={`${ICON_BUTTON} size-10`}>
                <X aria-hidden="true" className="size-5" />
              </Button>
            </div>
            <SidebarContent {...props} onNavigate={() => setDrawerOpen(false)} />
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </div>
  );
}
