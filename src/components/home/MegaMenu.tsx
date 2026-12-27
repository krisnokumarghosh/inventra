"use client";

import { useState } from "react";
import { Link } from "@heroui/react";
import { motion, useReducedMotion } from "motion/react";
import { GetStartedLink, LoginLink, useAccount } from "@/components/home/AccountLinks";
import SignOutButton from "@/components/authentication/SignOutButton";
import Socials from "@/components/home/Socials";
import { EASE_LD, EASE_OUT } from "@/lib/styles";

const TABS = [
  {
    label: "Modules",
    items: [
      { label: "Inventory & stock ledger", href: "/#modules" },
      { label: "Procurement & suppliers", href: "/#modules" },
      { label: "Sales & fulfillment", href: "/#modules" },
      { label: "Warehouses & transfers", href: "/#modules" },
      { label: "Finance & valuation", href: "/#modules" },
      { label: "Intelligence & reports", href: "/#modules" },
    ],
  },
  {
    label: "Teams",
    items: [
      { label: "Inventory managers", href: "/#roles" },
      { label: "Warehouse teams", href: "/#roles" },
      { label: "Procurement officers", href: "/#roles" },
      { label: "Sales & fulfillment", href: "/#roles" },
      { label: "Finance officers", href: "/#roles" },
      { label: "Owners & auditors", href: "/#roles" },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Dashboard", href: "/#dashboard" },
      { label: "How it works", href: "/#workflow" },
      { label: "Plans & pricing", href: "/#plans" },
      { label: "Roles & permissions", href: "/#roles" },
      { label: "Customers", href: "/#customers" },
    ],
  },
];

/** Full-screen dark menu: heavy group names on the left, their links in the middle, actions on the right. */
export default function MegaMenu({ onClose }: { onClose: () => void }) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const { session, loading } = useAccount();
  const tab = TABS[active];

  return (
    <motion.div
      id="mega-menu"
      data-lenis-prevent
      initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
      animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
      exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
      transition={{ duration: reduced ? 0 : 0.7, ease: EASE_LD }}
      className="on-dark fixed inset-0 z-95 flex flex-col overflow-y-auto bg-forest px-10 pt-28 pb-12 text-white max-md:px-4 max-md:pb-8"
    >
      <nav aria-label="Main" className="mt-auto grid grid-cols-[1.2fr_1fr_auto] items-end gap-x-12 gap-y-10 max-lg:grid-cols-1">
        <ul className="flex flex-col items-start gap-1">
          {TABS.map((item, i) => (
            <li key={item.label}>
              <button
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className={`type-display cursor-pointer font-black uppercase transition-colors duration-300 hover:text-yellow ${i === active ? "text-white" : "text-white/40"}`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <ul key={tab.label} className="flex flex-col items-start gap-3 lg:min-h-74 lg:justify-end">
          {tab.items.map((item, i) => (
            <motion.li
              key={item.label}
              initial={reduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.1 + i * 0.05 }}
            >
              <Link
                href={item.href}
                onClick={onClose}
                className="type-h3 h-auto rounded-sm text-white no-underline transition-colors duration-300 hover:text-yellow hover:no-underline"
              >
                {item.label}
              </Link>
            </motion.li>
          ))}
        </ul>

        <div className="flex flex-col items-start gap-8">
          <div>
            <p className="mb-4 text-base font-bold">Follow us:</p>
            <Socials />
          </div>
          <div className="flex flex-col items-start gap-3 max-lg:flex-row max-lg:flex-wrap">
            <GetStartedLink tone="white" onClick={onClose} />
            <LoginLink tone="yellow" onClick={onClose} />
            {!loading && session && <SignOutButton />}
          </div>
        </div>
      </nav>
    </motion.div>
  );
}
