"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { GetStartedLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import { SliderControls } from "@/components/home/Slider";

const STEPS = [
  {
    title: "Purchase",
    desc: "Raise a requisition, compare supplier quotes, and send the purchase order.",
    result: "Purchase order",
    image: "/images/lummi/slider-6.avif",
    alt: "A team checking boxes on warehouse shelves",
  },
  {
    title: "Receive",
    desc: "Record full or partial deliveries with batch, serial, and expiry details.",
    result: "Goods received note",
    image: "/images/lummi/slider-5.avif",
    alt: "A worker scanning a delivered box",
  },
  {
    title: "Store & transfer",
    desc: "Put stock into bins and move it between warehouses with approval.",
    result: "Stock ledger entry",
    image: "/images/lummi/article-1.avif",
    alt: "A forklift driving down a warehouse aisle",
  },
  {
    title: "Sell & dispatch",
    desc: "Reserve, pick, and pack each order, with backorders for what is short.",
    result: "Dispatch and COGS",
    image: "/images/lummi/slider-8.avif",
    alt: "A clear warehouse aisle between tall racks",
  },
  {
    title: "Count & reconcile",
    desc: "Cycle count, review the variance, and approve the adjustment.",
    result: "Audit trail",
    image: "/images/lummi/slider-7.avif",
    alt: "Colleagues counting boxes on shelves",
  },
];

/** Photo carousel of the five steps. It scrolls by touch, by arrow button or with the keyboard. */
export default function Workflow() {
  const track = useRef<HTMLOListElement>(null);
  const [scroll, setScroll] = useState({ index: 0, atEnd: false });

  const cardWidth = (list: HTMLOListElement) => (list.children[1] as HTMLElement).offsetLeft - (list.children[0] as HTMLElement).offsetLeft;

  function onScroll() {
    const list = track.current;
    if (!list) return;
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
    // On wide screens the last cards share the final position, so its dot marks the last step.
    const index = atEnd ? STEPS.length - 1 : Math.round(list.scrollLeft / cardWidth(list));
    if (index !== scroll.index || atEnd !== scroll.atEnd) setScroll({ index, atEnd });
  }

  function go(direction: 1 | -1) {
    const list = track.current;
    if (!list) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: direction * cardWidth(list), behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <section id="workflow" className="scroll-mt-20 py-28 max-md:py-16">
      <div className="flex items-end justify-between gap-8 px-10 max-md:flex-col max-md:items-start max-md:px-4">
        <div>
          <RevealText as="h2" text="From purchase order to *dispatch*" className="type-h2 max-w-4xl" />
          <ScrollText
            text="Before an order reaches your customer, the stock has already come a long way. Every step leaves a record, so every unit is accounted for."
            className="mt-5 max-w-2xl"
          />
        </div>
        <GetStartedLink tone="yellow">Start tracking</GetStartedLink>
      </div>

      <ol
        ref={track}
        tabIndex={0}
        aria-label="Workflow steps"
        onScroll={onScroll}
        className="mt-14 flex snap-x snap-mandatory scroll-px-10 [scrollbar-width:none] gap-4 overflow-x-auto px-10 py-1 max-md:mt-10 max-md:scroll-px-4 max-md:px-4"
      >
        {STEPS.map((step, i) => (
          <li key={step.title} className="w-90 shrink-0 snap-start max-md:w-72">
            <div className="relative aspect-3/4 overflow-hidden rounded-2xl bg-sand ring-1 ring-line/50">
              <Image src={step.image} alt={step.alt} fill sizes="23rem" className="object-cover" />
              <span className="absolute top-4 left-4 shape-pill border border-line/60 bg-surface/92 px-4 py-2 text-base leading-none font-bold text-ink shadow-sm backdrop-blur-sm">{step.result}</span>
            </div>
            <h3 className="type-h4 mt-5">
              <span className="text-green">0{i + 1}</span> {step.title}
            </h3>
            <p className="mt-2 pr-4 text-base">{step.desc}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex items-center justify-between px-10 max-md:px-4">
        <div aria-hidden="true" className="flex gap-2">
          {STEPS.map((step, i) => (
            <span key={step.title} className={`size-2 rounded-full transition-colors duration-300 ${i === scroll.index ? "bg-ink" : "bg-line"}`} />
          ))}
        </div>
        <SliderControls label="step" go={go} atStart={scroll.index === 0} atEnd={scroll.atEnd} />
      </div>
    </section>
  );
}
