"use client";

import { useEffect, useState } from "react";
import { Button, Link } from "@heroui/react";
import { useLenis } from "lenis/react";
import { AnimatePresence, motion } from "motion/react";
import PlusBox from "@/components/ui/PlusBox";
import PlusIcon from "@/components/ui/PlusIcon";
import { EASE_LD, actionClass, inkButtonClass } from "@/lib/styles";

const MODULE_LINKS = [
  { label: "Inventory & stock ledger", color: "bg-teal" },
  { label: "Procurement & suppliers", color: "bg-plum" },
  { label: "Sales & fulfillment", color: "bg-crimson" },
  { label: "Warehouses & transfers", color: "bg-goldenrod" },
  { label: "Finance & valuation", color: "bg-pumpkin" },
  { label: "Intelligence & reports", color: "bg-teal-200" },
];

const TEAM_LINKS = [
  "Inventory managers",
  "Warehouse teams",
  "Procurement officers",
  "Sales & fulfillment",
  "Finance officers",
  "Owners & auditors",
];

const PLATFORM_LINKS = [
  "Plans & pricing",
  "Multi-tenant security",
  "Roles & permissions",
  "Audit trail",
  "Integrations",
  "What's new",
];

const plain = (labels: string[]) => labels.map((label) => ({ label, color: "" }));

const COLUMNS = [
  { heading: "Platform modules", href: "#modules", links: MODULE_LINKS },
  { heading: "Built for your team", href: "#modules", links: plain(TEAM_LINKS) },
  { heading: "Why Inventra", href: "#plans", links: plain(PLATFORM_LINKS) },
];

const navLinkClass =
  "group flex h-auto items-center rounded-none px-6 text-base text-ink uppercase no-underline hover:text-ink hover:no-underline max-md:px-3";

const headingClass = "mt-0 mb-4 text-base font-medium text-muted uppercase";

/** Letters roll up one after another on hover. */
function RollText({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="flex h-[1.3em] overflow-hidden leading-[1.3] whitespace-pre">
        {text.split("").map((char, i) => (
          <span
            key={i}
            className="transition-transform duration-500 ease-ld [text-shadow:0_1.3em_currentColor] group-hover:translate-y-[-1.3em]"
            style={{ transitionDelay: `${i * 15}ms` }}
          >
            {char}
          </span>
        ))}
      </span>
    </>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const lenis = useLenis();
  const close = () => setOpen(false);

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
      <header className="fixed inset-x-0 top-0 z-100 flex h-16.5 items-stretch justify-between border-b border-ink bg-paper">
        <Link
          href="#top"
          aria-label="Inventra home"
          className="flex h-auto items-center gap-1 rounded-none px-6 text-[1.25rem] leading-none font-semibold tracking-[-0.04em] text-ink no-underline hover:text-ink hover:no-underline max-md:px-4"
        >
          INVENTRA
          <PlusIcon className="size-4" />
        </Link>

        <div className="flex items-stretch">
          <Link href="/register" className={`${navLinkClass} max-md:hidden`}>
            <RollText text="Get started" />
          </Link>
          <Button
            variant="ghost"
            aria-expanded={open}
            aria-controls="mega-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onPress={() => setOpen((v) => !v)}
            className="grid h-auto w-16 min-w-0 place-items-center rounded-none border-0 bg-transparent p-0 text-ink hover:bg-transparent data-[hovered=true]:bg-transparent"
          >
            <span className={`transition-transform duration-500 ease-ld ${open ? "rotate-45" : ""}`}>
              <PlusIcon className="size-4.5" />
            </span>
          </Button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mega-menu"
            data-lenis-prevent
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.7, ease: EASE_LD }}
            className="fixed inset-x-0 top-16.5 z-95 max-h-[calc(100svh-4.0625rem-1px)] overflow-y-auto border-b border-ink bg-paper px-6 py-12 max-md:px-4 max-md:py-6"
          >
            <nav aria-label="Main" className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-8">
              {COLUMNS.map((column) => (
                <div key={column.heading}>
                  <h2 className={headingClass}>{column.heading}</h2>
                  <ul className="m-0 list-none p-0">
                    {column.links.map((link) => (
                      <li key={link.label} className="border-t border-border-muted">
                        <Link
                          href={column.href}
                          onClick={close}
                          className="flex h-fit w-full items-center gap-3 rounded-none py-3 text-[1.125rem] text-ink no-underline transition-colors duration-200 hover:text-teal hover:no-underline"
                        >
                          {link.color && <span className={`size-3 shrink-0 ${link.color}`} />}
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="max-md:order-first">
                <h2 className={headingClass}>Start here</h2>
                <p className="mt-0 mb-6 text-[1.125rem] leading-[1.4]">
                  Accurate stock, reliable purchasing and fulfillment, and financial clarity, in one connected
                  system for every warehouse you run.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href="/register" onClick={close} className={inkButtonClass}>
                    Get started
                    <PlusBox className="bg-white text-ink" />
                  </Link>
                  <Link
                    href="/login"
                    onClick={close}
                    className={`${actionClass} border border-ink px-4 py-3 text-ink transition-colors duration-300 hover:bg-ink hover:text-white`}
                  >
                    Login
                  </Link>
                </div>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
