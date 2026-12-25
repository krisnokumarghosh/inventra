import type { BezierDefinition } from "motion/react";

/** Signature easing shared by CSS (`ease-ld`) and Motion animations. */
export const EASE_LD: BezierDefinition = [0.625, 0.05, 0, 1];

/** Softer easing used for pop and line-reveal entrances. */
export const EASE_OUT: BezierDefinition = [0.22, 1, 0.36, 1];

/** Rounded input or select. Add aria-invalid to turn the border red. */
export const controlClass =
  "block h-13 w-full rounded-xl border border-line bg-green-50 px-4 text-lg font-medium text-ink transition-colors placeholder:text-muted hover:border-green aria-invalid:border-danger aria-invalid:bg-danger-100";
