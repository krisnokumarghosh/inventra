"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import PlusIcon from "@/components/ui/PlusIcon";
import { EASE_OUT } from "@/lib/styles";

type Segment = { color: string; size: number; plus?: "left" | "right" };
type Row = { width: string; segments: Segment[] };

const LEFT: Row[] = [
  {
    width: "w-full",
    segments: [
      { color: "bg-goldenrod-100", size: 56 },
      { color: "bg-goldenrod-200", size: 119 },
      { color: "bg-goldenrod", size: 509, plus: "left" },
    ],
  },
  {
    width: "w-[71.7%]",
    segments: [
      { color: "bg-plum", size: 175, plus: "left" },
      { color: "bg-plum-200", size: 257 },
      { color: "bg-plum-100", size: 58 },
    ],
  },
  {
    width: "w-[63.3%]",
    segments: [
      { color: "bg-pumpkin-100", size: 111 },
      { color: "bg-pumpkin-200", size: 64 },
      { color: "bg-pumpkin", size: 258, plus: "right" },
    ],
  },
];

const RIGHT: Row[] = [
  {
    width: "w-[56.7%]",
    segments: [
      { color: "bg-teal-100", size: 73 },
      { color: "bg-teal-200", size: 74 },
      { color: "bg-teal", size: 270, plus: "left" },
    ],
  },
  {
    width: "w-[71.9%]",
    segments: [
      { color: "bg-goldenrod", size: 259, plus: "left" },
      { color: "bg-goldenrod-100", size: 150 },
      { color: "bg-goldenrod-200", size: 120 },
    ],
  },
  {
    width: "w-full",
    segments: [
      { color: "bg-crimson-100", size: 100 },
      { color: "bg-crimson-200", size: 366 },
      { color: "bg-crimson", size: 270, plus: "right" },
    ],
  },
];

/** Each row pops its plus, then draws its segments outward from that point. */
export default function HeroBars({ side, className = "" }: { side: "left" | "right"; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const rows = side === "left" ? LEFT : RIGHT;

  useEffect(() => {
    if (reduce || !ref.current) return;
    const group = side === "left" ? 0 : 1;

    const animations = Array.from(ref.current.children).flatMap((row, i) => {
      const segments = Array.from(row.children) as HTMLElement[];
      const anchor = segments.findIndex((s) => s.querySelector("svg"));
      const delay = 0.1 + group * 0.25 + i * 0.12;
      const fromRight = segments[anchor].dataset.plus === "right";
      const ordered = fromRight ? [...segments].reverse() : [...segments.slice(anchor), ...segments.slice(0, anchor).reverse()];
      ordered.forEach((s) => {
        const leftOfAnchor = segments.indexOf(s) < anchor;
        s.style.transformOrigin = fromRight || leftOfAnchor ? "right" : "left";
      });
      const widths = ordered.map((s) => s.offsetWidth);
      const total = widths.reduce((a, b) => a + b, 0);

      return [
        animate(
          segments[anchor].querySelector("svg")!,
          { transform: ["scale(0.4)", "scale(1)"], opacity: [0, 1] },
          { duration: 0.5, ease: EASE_OUT, delay },
        ),
        animate(0, total, {
          duration: 0.4 + total / 700,
          ease: "easeOut",
          delay: delay + 0.4,
          onUpdate: (drawn) => {
            let start = 0;
            ordered.forEach((s, j) => {
              s.style.scale = `${Math.min(1, Math.max(0, (drawn - start) / widths[j]))} 1`;
              start += widths[j];
            });
          },
        }),
      ];
    });

    return () => animations.forEach((a) => a.stop());
  }, [reduce, side]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`flex flex-col ${side === "right" ? "items-end" : ""} ${className}`}
    >
      {rows.map((row) => (
        <div key={row.width + row.segments[0].color} className={`flex h-8 max-md:h-5 ${row.width}`}>
          {row.segments.map((segment, i) => (
            <div
              key={i}
              data-plus={segment.plus}
              className={`relative h-full basis-0 motion-reduce:scale-100! ${segment.color}`}
              style={{ flexGrow: segment.size, scale: "0 1" }}
            >
              {segment.plus && (
                <PlusIcon
                  className={`absolute top-1/2 size-3 -translate-y-1/2 text-ink opacity-0 motion-reduce:opacity-100! ${
                    segment.plus === "left" ? "left-4" : "right-4"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
