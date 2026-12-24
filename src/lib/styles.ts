import type { BezierDefinition } from "motion/react";

/** Signature easing shared by CSS (`ease-ld`) and Motion animations. */
export const EASE_LD: BezierDefinition = [0.625, 0.05, 0, 1];

/** Softer easing used for pop and line-reveal entrances. */
export const EASE_OUT: BezierDefinition = [0.22, 1, 0.36, 1];

/** Uppercase call-to-action link with a leading or trailing plus box. */
export const actionClass =
  "group inline-flex h-fit w-fit items-center gap-2 rounded-none text-[1.125rem] leading-none font-medium uppercase no-underline hover:no-underline";

/** Solid ink button, e.g. "All articles". */
export const inkButtonClass = `${actionClass} bg-ink p-3 pl-4 text-white transition-colors duration-300 hover:bg-teal hover:text-white`;
