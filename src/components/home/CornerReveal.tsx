"use client";

import { useRef, type ReactNode } from "react";
import { useInView } from "motion/react";

const corner = "absolute size-32 transition-[top,left] duration-1200 ease-ld max-md:size-16";

/** Framed square: two corner blocks part from the centre as the media opens. */
export default function CornerReveal({
  children,
  className = "",
  cornerClass,
}: {
  children: ReactNode;
  className?: string;
  cornerClass: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useInView(ref, { once: true, amount: 0.35 });

  return (
    <div ref={ref} className={`relative aspect-square w-full ${className}`}>
      <span
        aria-hidden="true"
        className={`${corner} ${cornerClass} ${
          shown ? "top-0 left-0" : "top-[calc(50%-8rem)] left-[calc(50%-8rem)]"
        }`}
      />
      <span
        aria-hidden="true"
        className={`${corner} ${cornerClass} ${
          shown
            ? "top-[calc(100%-8rem)] left-[calc(100%-8rem)] max-md:top-[calc(100%-4rem)] max-md:left-[calc(100%-4rem)]"
            : "top-1/2 left-1/2"
        }`}
      />
      <div
        className={`absolute inset-16 overflow-hidden transition-[clip-path] duration-1200 ease-ld max-md:inset-8 ${
          shown ? "[clip-path:inset(0)]" : "[clip-path:inset(50%)]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
