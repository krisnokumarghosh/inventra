"use client";

import { Fragment, useEffect, useRef, type ElementType } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/styles";

/** Slides text up line by line from behind a mask when it scrolls into view. */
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

  return (
    <Tag ref={ref} className={className}>
      {text.split(" ").map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="my-[-0.2em] inline-block overflow-hidden py-[0.2em] align-top">
            <span
              data-word
              className="inline-block motion-reduce:transform-none!"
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
