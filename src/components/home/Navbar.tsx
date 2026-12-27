"use client";

import { useEffect, useState } from "react";
import { Button, Link } from "@heroui/react";
import { useLenis } from "lenis/react";
import { AnimatePresence, useMotionValueEvent, useScroll } from "motion/react";
import { useAccount } from "@/components/home/AccountLinks";
import SignOutButton from "@/components/authentication/SignOutButton";
import MegaMenu from "@/components/home/MegaMenu";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Wordmark from "@/components/ui/Wordmark";

const LINKS = [
  { label: "Modules", href: "/#modules" },
  { label: "How it works", href: "/#workflow" },
  { label: "Plans", href: "/#plans" },
];

/** Four dots that spread apart on hover and gather when the menu is open. */
function Dots({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className={`grid grid-cols-2 transition-[gap,rotate] duration-500 ease-ld ${open ? "rotate-45 gap-0.5" : "gap-1.5 group-hover:rotate-90"}`}>
      {[0, 1, 2, 3].map((dot) => (
        <span key={dot} className="size-1 rounded-full bg-current" />
      ))}
    </span>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { session, loading } = useAccount();
  const lenis = useLenis();
  const { scrollY } = useScroll();

  // The bar gets its frosted background once content can pass under it.
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [open, lenis]);

  return (
    <>
      <header
        className={`fixed inset-x-7 top-3 z-100 flex h-17 items-center justify-between rounded-2xl border px-3 transition-[background-color,border-color,color,box-shadow] duration-500 max-md:inset-x-2 max-md:top-2 max-md:px-2 ${
          open
            ? "on-dark border-transparent text-white"
            : `text-green ${scrolled ? "border-line/70 bg-surface/85 shadow-sm backdrop-blur-md" : "border-transparent"}`
        }`}
      >
        <Link href="/" aria-label="Inventra home" onClick={() => setOpen(false)} className="h-auto rounded-lg text-current no-underline hover:text-current">
          <Wordmark className="h-6.5 max-md:h-5" />
        </Link>

        <div className="flex items-center gap-3">
          {!open && (
            <nav aria-label="Sections" className="mr-4 flex gap-8 max-lg:hidden">
              {LINKS.map(({ label, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="h-auto cursor-pointer rounded-sm bg-linear-to-r from-current to-current bg-size-[0%_2px] bg-bottom-left bg-no-repeat pb-0.5 text-lg font-bold text-green uppercase no-underline transition-[background-size] duration-500 ease-ld hover:bg-size-[100%_2px] hover:text-green hover:no-underline"
                >
                  {label}
                </Link>
              ))}
            </nav>
          )}
          <ThemeToggle variant="nav" onDark={open} />
          {loading ? (
            <span role="status" className="h-11.5 w-36 animate-pulse shape-pill bg-mist motion-reduce:animate-none max-md:hidden">
              <span className="sr-only">Checking your account</span>
            </span>
          ) : (
            <>
              <Link
                href={session ? "/dashboard" : "/login"}
                onClick={() => setOpen(false)}
                className="flex h-11.5 cursor-pointer items-center shape-pill border border-line/60 bg-mist px-6 text-lg font-bold text-ink no-underline transition-colors duration-300 hover:bg-line hover:text-ink hover:no-underline max-md:hidden"
              >
                {session ? "Dashboard" : "Log in"}
              </Link>
              {session && <SignOutButton className="max-md:hidden" />}
            </>
          )}
          <ThemeToggle className="size-11.5" />
          <Button
            variant="ghost"
            aria-expanded={open}
            aria-controls="mega-menu"
            onPress={() => setOpen((value) => !value)}
            className="group flex h-11.5 min-w-0 cursor-pointer items-center gap-4 shape-pill border-0 bg-yellow px-5 text-lg font-bold text-on-accent transition-colors duration-300 hover:bg-yellow hover:text-on-accent data-[hovered=true]:bg-yellow data-[hovered=true]:text-on-accent"
          >
            {open ? "Close" : "Menu"}
            <Dots open={open} />
          </Button>
        </div>
      </header>

      <AnimatePresence>{open && <MegaMenu onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}
