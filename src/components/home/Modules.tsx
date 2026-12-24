"use client";

import { useRef } from "react";
import { Link } from "@heroui/react";
import { useLenis } from "lenis/react";
import { MODULE_ART } from "@/components/home/art/ModuleArt";
import RevealText from "@/components/home/RevealText";
import PlusBox from "@/components/ui/PlusBox";
import { actionClass } from "@/lib/styles";

const MODULES = [
  {
    key: "stock",
    tone: "bg-teal text-white",
    rail: "Inventory",
    title: "Know exactly what you have, where it is, and what it's worth.",
    sub: "One living stock ledger for every SKU.",
    desc: "Track available, reserved, damaged, quarantined, in-transit, and expired quantities across batches, serials, bins, and units of measure — with a complete audit trail behind every movement.",
    link: "Explore inventory",
  },
  {
    key: "procurement",
    tone: "bg-plum text-white",
    rail: "Procurement",
    title: "Buy smarter, receive faster, and stop chasing purchase orders.",
    sub: "From requisition to goods received, in one flow.",
    desc: "Compare supplier quotes, issue purchase orders, receive partially or fully with GRN, and keep outstanding payables and supplier performance side by side.",
    link: "Explore procurement",
  },
  {
    key: "fulfillment",
    tone: "bg-crimson text-white",
    rail: "Fulfillment",
    title: "Promise confidently. Reserve, pick, and dispatch without overselling.",
    sub: "Every order flows from reservation to dispatch.",
    desc: "Reserve stock safely under concurrency, handle partial fulfillment and backorders, and block expired batches before they ever leave the warehouse.",
    link: "Explore fulfillment",
  },
  {
    key: "warehouse",
    tone: "bg-goldenrod text-ink",
    rail: "Warehouses",
    title: "Run every warehouse, bin, and transfer from one clear view.",
    sub: "Multi-warehouse visibility without the spreadsheets.",
    desc: "Request, approve, dispatch, and receive inter-warehouse transfers — including partial receipts and discrepancy handling — plus cycle counts and variance adjustments.",
    link: "Explore warehouses",
  },
  {
    key: "finance",
    tone: "bg-pumpkin text-white",
    rail: "Finance",
    title: "Costs and margins you can defend, down to the last unit.",
    sub: "FIFO and weighted average cost, calculated properly.",
    desc: "Maintain FIFO cost layers and recalculate WAC after every receipt. See real COGS, gross profit, holding costs, and inventory valuation by product and warehouse.",
    link: "Explore finance",
  },
  {
    key: "intelligence",
    tone: "bg-teal-200 text-ink",
    rail: "Intelligence",
    title: "Spot risk early and turn stock data into decisions.",
    sub: "Signals that tell your team what to do next.",
    desc: "Low-stock predictions, automatic reorder suggestions, fast and slow movers, dead stock, stock aging, and expiry reports — with dashboards and exports your team will actually use.",
    link: "Explore intelligence",
  },
];

/** Each module sticks in place while the next one slides over and dims it. */
export default function Modules() {
  const list = useRef<HTMLDivElement>(null);

  useLenis(() => {
    const rows = list.current?.children;
    if (!rows) return;
    Array.from(rows).forEach((row, i) => {
      const next = rows[i + 1];
      if (!next) return;
      const covered = 1 - next.getBoundingClientRect().top / window.innerHeight;
      const dim = row.lastElementChild as HTMLElement;
      dim.style.opacity = String(0.45 * Math.min(1, Math.max(0, covered)));
    });
  });

  return (
    <div id="modules" ref={list} className="relative bg-ink">
      {MODULES.map((m, i) => (
        <article
          key={m.key}
          className="group relative grid grid-cols-[4.65%_45.35%_1fr] border-b border-white bg-ink text-white max-md:grid-cols-1 md:sticky md:top-[min(0px,100svh-61.4rem)] md:h-[61.4rem]"
        >
          <div
            className={`flex flex-col items-center justify-between px-2 py-12 text-base max-md:flex-row max-md:px-4 max-md:py-4 ${m.tone}`}
          >
            <span>0{i + 1}</span>
            <span className="uppercase md:rotate-180 md:[writing-mode:vertical-rl]">{m.rail}</span>
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-16 px-12 pt-12 pb-20 max-md:gap-8 max-md:px-4 max-md:pt-6 max-md:pb-10">
            <RevealText as="h2" text={m.title} className="type-h2 m-0 max-w-136 font-normal" />
            <div className="pr-4">
              <h3 className="type-h3 m-0 mb-4 font-normal">{m.sub}</h3>
              <p className="m-0 text-[1.125rem] leading-[1.4] text-muted-dark">{m.desc}</p>
              <Link href="#demo" className={`${actionClass} mt-8 text-white hover:text-white`}>
                <PlusBox className={m.tone} />
                {m.link}
              </Link>
            </div>
          </div>

          <div
            className={`flex items-center justify-center overflow-hidden border-l border-white p-8 max-md:aspect-square max-md:border-l-0 ${m.tone}`}
          >
            <div className="w-full max-w-176 transition-transform duration-1000 ease-ld group-hover:scale-105 [&_svg]:h-auto [&_svg]:w-full">
              {MODULE_ART[m.key]}
            </div>
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black opacity-0" />
        </article>
      ))}
    </div>
  );
}
