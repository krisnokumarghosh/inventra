"use client";

import { useState, type PointerEvent } from "react";
import { Link } from "@heroui/react";
import { motion, useReducedMotion } from "motion/react";
import { TickerArt } from "@/components/home/art/TickerArt";
import PlusBox from "@/components/ui/PlusBox";
import Wordmark from "@/components/ui/Wordmark";
import { EASE_LD, EASE_OUT, actionClass, inkButtonClass } from "@/lib/styles";

const TABS = [
  {
    label: "Modules",
    items: [
      { label: "Inventory & stock ledger", art: "ledger", href: "/#modules" },
      { label: "Procurement & suppliers", art: "purchase", href: "/#modules" },
      { label: "Sales & fulfillment", art: "fulfillment", href: "/#modules" },
      { label: "Warehouses & transfers", art: "warehouse", href: "/#modules" },
      { label: "Finance & valuation", art: "valuation", href: "/#modules" },
      { label: "Intelligence & reports", art: "reorder", href: "/#modules" },
    ],
  },
  {
    label: "Teams",
    items: [
      { label: "Inventory managers", art: "ledger", href: "/#roles" },
      { label: "Warehouse teams", art: "warehouse", href: "/#roles" },
      { label: "Procurement officers", art: "purchase", href: "/#roles" },
      { label: "Sales & fulfillment", art: "fulfillment", href: "/#roles" },
      { label: "Finance officers", art: "valuation", href: "/#roles" },
      { label: "Owners & auditors", art: "roles", href: "/#roles" },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Dashboard", art: "reorder", href: "/#dashboard" },
      { label: "How it works", art: "audit", href: "/#workflow" },
      { label: "Plans & pricing", art: "valuation", href: "/#plans" },
      { label: "Roles & permissions", art: "roles", href: "/#roles" },
      { label: "Customers", art: "fulfillment", href: "/#customers" },
    ],
  },
];

/** Slides the dark row fill in from, and out towards, the edge the pointer crosses. */
function fillRow(event: PointerEvent<HTMLElement>, entering: boolean) {
  const fill = event.currentTarget.querySelector<HTMLElement>("[data-fill]");
  if (!fill) return;
  const box = event.currentTarget.getBoundingClientRect();
  const edge = event.clientY < box.top + box.height / 2 ? "-101%" : "101%";

  if (entering) {
    fill.style.transition = "none";
    fill.style.translate = `0 ${edge}`;
    void fill.offsetHeight;
    fill.style.transition = "";
  }
  fill.style.translate = entering ? "0 0" : `0 ${edge}`;
}

/** Full-screen menu: wordmark on top, large tabs on the left, their links on the right. */
export default function MegaMenu({ onClose }: { onClose: () => void }) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const tab = TABS[active];

  return (
    <motion.div
      id="mega-menu"
      data-lenis-prevent
      initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
      animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
      exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
      transition={{ duration: reduced ? 0 : 0.6, ease: EASE_LD }}
      className="fixed inset-x-0 top-16.5 z-95 flex h-[calc(100svh-4.125rem)] flex-col overflow-y-auto border-b border-ink bg-paper"
    >
      <div className="flex h-[28%] min-h-40 shrink-0 items-start border-b border-ink px-6 pt-12 max-md:hidden">
        <Wordmark className="max-w-[40%] text-ink" />
      </div>

      <nav aria-label="Main" className="grid flex-1 grid-cols-2 max-md:flex max-md:flex-col lg:min-h-0">
        <div className="flex flex-col justify-between gap-8 border-r border-ink p-6 max-md:border-r-0 max-md:border-b max-md:p-4">
          <div className="flex flex-wrap gap-2">
            <Link href="/register" onClick={onClose} className={inkButtonClass}>
              Get started
              <PlusBox className="bg-white text-ink" />
            </Link>
            <Link href="/login" onClick={onClose} className={`${actionClass} border border-ink px-4 py-3 text-ink transition-colors duration-300 hover:bg-ink hover:text-white`}>
              Login
            </Link>
          </div>

          <ul className="flex flex-col items-start max-md:flex-row max-md:flex-wrap max-md:gap-x-6">
            {TABS.map((item, i) => (
              <li key={item.label}>
                <button
                  type="button"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                  className={`type-h1 flex cursor-pointer items-start gap-2 py-1 text-left transition-colors duration-500 ease-ld hover:text-ink max-md:type-h3 ${i === active ? "text-ink" : "text-muted"}`}
                >
                  {item.label}
                  <span className="text-sm leading-none tracking-normal">{String(item.items.length).padStart(2, "0")}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <ul key={tab.label} className="flex flex-col lg:min-h-0 lg:overflow-y-auto">
          {tab.items.map((item, i) => (
            <motion.li
              key={item.label}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.15 + i * 0.05 }}
              className="flex flex-1 border-b border-ink last:border-b-0"
            >
              <Link
                href={item.href}
                onClick={onClose}
                onPointerEnter={(e) => fillRow(e, true)}
                onPointerLeave={(e) => fillRow(e, false)}
                className="group type-h4 relative flex h-auto min-h-18 w-full flex-1 items-center gap-4 overflow-hidden rounded-none px-6 text-ink no-underline transition-colors duration-300 hover:text-white hover:no-underline focus-visible:-outline-offset-4 max-md:px-4"
              >
                <span data-fill aria-hidden="true" className="absolute inset-0 translate-y-[101%] bg-ink transition-[translate] duration-500 ease-ld group-focus-visible:!translate-y-0" />
                <span className="relative size-12 shrink-0">
                  <TickerArt kind={item.art} />
                </span>
                <span className="relative group-focus-visible:text-white">{item.label}</span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </nav>
    </motion.div>
  );
}
