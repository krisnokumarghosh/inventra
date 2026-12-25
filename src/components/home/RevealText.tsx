"use client";

import { Fragment, useEffect, useRef, type ElementType } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/styles";

/** Slides text up line by line from behind a mask when it scrolls into view. Words between *asterisks* are set in serif italic. */
export default function RevealText({
  text,
  as: Tag = "p",
  className,
  delay = 0,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!inView || reduce || !ref.current) return;
    let line = -1;
    let top = Number.NaN;
    ref.current.querySelectorAll<HTMLElement>("[data-word]").forEach((word) => {
      const offset = word.parentElement!.offsetTop;
      if (offset !== top) {
        top = offset;
        line += 1;
      }
      animate(
        word,
        { transform: ["translateY(130%)", "translateY(0%)"] },
        { duration: 1.1, ease: EASE_OUT, delay: delay + line * 0.14 },
      );
    });
  }, [inView, reduce, delay, text]);

  // Odd parts sit between asterisks.
  const words = text
    .split("*")
    .flatMap((part, i) => part.split(" ").filter(Boolean).map((word) => ({ word, accent: i % 2 === 1 })));

  return (
    <Tag ref={ref} className={className}>
      {words.map(({ word, accent }, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="-mx-[0.12em] my-[-0.2em] inline-block overflow-hidden px-[0.12em] py-[0.2em] align-top">
            <span
              data-word
              className={`inline-block motion-reduce:transform-none! ${accent ? "type-accent" : ""}`}
              style={{ transform: "translateY(130%)" }}
            >
              {word}
            </span>
          </span>{" "}
        </Fragment>
      ))}
    </Tag>
  );
}
