"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Drawer } from "@heroui/react";
import { Menu, X } from "lucide-react";
import SidebarContent, { type SidebarProps } from "@/components/dashboard/SidebarContent";
import Wordmark from "@/components/ui/Wordmark";

/** The logo, leading to the public homepage. */
function HomeLink({ className, size }: { className?: string; size: string }) {
  return (
    <Link href="/" aria-label="Inventra home" className={`rounded-sm ${className ?? ""}`}>
      <Wordmark className={size} />
    </Link>
  );
}

/** Fixed green panel on desktop. On smaller screens, a top bar whose Menu button opens the same panel. */
export default function DashboardSideBar(props: SidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="on-dark sticky top-4 flex h-[calc(100svh-2rem)] w-56 shrink-0 flex-col rounded-2xl bg-green p-3 text-white max-lg:hidden">
        <HomeLink size="h-4" className="mt-1 mb-4 ml-2 self-start" />
        <SidebarContent {...props} />
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 bg-paper py-3 lg:hidden">
        <HomeLink size="h-5" className="text-green" />
        <Button onPress={() => setOpen(true)} className="h-11 min-w-0 cursor-pointer gap-2 shape-pill bg-yellow px-5 text-base font-bold text-ink">
          Menu
          <Menu aria-hidden="true" className="size-5" />
        </Button>
        <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
          <Drawer.Content placement="left">
            <Drawer.Dialog aria-label="Dashboard menu" className="on-dark w-72 rounded-r-2xl! bg-green p-4 font-medium text-white">
              <div className="mb-4 flex items-center justify-between">
                <HomeLink size="h-5" />
                <Button
                  isIconOnly
                  aria-label="Close menu"
                  onPress={() => setOpen(false)}
                  className="size-10 min-w-0 cursor-pointer rounded-full bg-white/10 text-white hover:bg-white/20 data-[hovered=true]:bg-white/20"
                >
                  <X aria-hidden="true" className="size-5" />
                </Button>
              </div>
              <SidebarContent {...props} onNavigate={() => setOpen(false)} />
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </header>
    </>
  );
}
