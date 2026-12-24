"use client";

import { useRef } from "react";
import { Link } from "@heroui/react";
import { motion, useScroll, useTransform } from "motion/react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import Newsletter from "@/components/layout/Newsletter";
import Wordmark from "@/components/ui/Wordmark";

const FOOTER_COLUMNS: {
  heading: string;
  links: { label: string; href: string }[];
  sub?: { heading: string; links: { label: string; href: string }[] };
}[] = [
  {
    heading: "Modules",
    links: [
      { label: "Inventory & stock ledger", href: "#modules" },
      { label: "Procurement & suppliers", href: "#modules" },
      { label: "Sales & fulfillment", href: "#modules" },
      { label: "Warehouses & transfers", href: "#modules" },
      { label: "Finance & valuation", href: "#modules" },
      { label: "Intelligence & reports", href: "#modules" },
    ],
  },
  {
    heading: "Who it’s for",
    links: [
      { label: "Retailers", href: "#modules" },
      { label: "Distributors", href: "#modules" },
      { label: "Wholesalers", href: "#modules" },
      { label: "Multi-warehouse teams", href: "#modules" },
      { label: "Finance & audit", href: "#modules" },
      { label: "Plans & pricing", href: "#plans" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Dashboard", href: "#dashboard" },
      { label: "Customers", href: "#customers" },
      { label: "How it works", href: "#workflow" },
      { label: "Contact us", href: "#demo" },
    ],
    sub: {
      heading: "Resources",
      links: [
        { label: "Help center", href: "#top" },
        { label: "API documentation", href: "#top" },
        { label: "Security", href: "#roles" },
        { label: "System status", href: "#top" },
      ],
    },
  },
  {
    heading: "Built for",
    links: [
      { label: "Inventory managers", href: "#modules" },
      { label: "Warehouse teams", href: "#modules" },
      { label: "Procurement officers", href: "#modules" },
      { label: "Sales & fulfillment", href: "#modules" },
      { label: "Finance officers", href: "#modules" },
      { label: "Owners & admins", href: "#modules" },
    ],
  },
];

const SOCIALS = [
  { name: "X", Icon: FaXTwitter },
  { name: "Instagram", Icon: FaInstagram },
  { name: "Facebook", Icon: FaFacebookF },
  { name: "LinkedIn", Icon: FaLinkedinIn },
];

const linkClass =
  "h-fit w-fit rounded-none text-[1.125rem] leading-[1.4] font-medium text-white no-underline transition-colors duration-200 hover:text-teal-200 hover:no-underline";

const smallLinkClass =
  "h-fit w-fit rounded-none text-xs font-normal text-white no-underline hover:text-white hover:underline";

function FooterLinks({ heading, links }: { heading: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="mt-0 mb-4 text-base font-normal text-muted-dark">{heading}</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The footer is uncovered from above while it brightens into place.
  const y = useTransform(scrollYProgress, [0, 1], ["-25%", "0%"]);
  const glare = useTransform(scrollYProgress, [0, 1], [0.6, 0]);

  return (
    <footer ref={ref} className="relative overflow-hidden bg-ink text-white">
      <motion.div style={{ y }} className="px-6 pt-12 pb-4 motion-reduce:transform-none! max-md:px-4">
        <div className="grid grid-cols-4 gap-x-4 gap-y-12 pb-12 max-md:grid-cols-2">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading} className="flex flex-col gap-12">
              <FooterLinks heading={column.heading} links={column.links} />
              {column.sub && <FooterLinks heading={column.sub.heading} links={column.sub.links} />}
            </div>
          ))}
          <div className="col-start-4 max-md:col-span-2 max-md:col-start-1">
            <Newsletter />
          </div>
        </div>

        <Wordmark className="py-6" />

        <div className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
          <span>© 2026 Inventra. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            {["Privacy policy", "Terms of service", "Cookie settings"].map((label) => (
              <Link key={label} href="#top" className={smallLinkClass}>
                {label}
              </Link>
            ))}
            {SOCIALS.map(({ name, Icon }) => (
              <Link key={name} href="#top" aria-label={`Inventra on ${name}`} className={smallLinkClass}>
                <Icon className="size-4" />
              </Link>
            ))}
          </div>
        </div>
      </motion.div>
      <motion.div
        aria-hidden="true"
        style={{ opacity: glare }}
        className="pointer-events-none absolute inset-0 bg-white motion-reduce:hidden"
      />
    </footer>
  );
}
