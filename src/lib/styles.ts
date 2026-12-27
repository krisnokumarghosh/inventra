import type { BezierDefinition } from "motion/react";

/** Signature easing shared by CSS (`ease-ld`) and Motion animations. */
export const EASE_LD: BezierDefinition = [0.625, 0.05, 0, 1];

/** Softer easing used for pop and line-reveal entrances. */
export const EASE_OUT: BezierDefinition = [0.22, 1, 0.36, 1];

/** Rounded input or select. Add aria-invalid to turn the border red. */
export const controlClass =
  "block h-13 w-full rounded-xl border border-line bg-green-50 px-4 text-lg font-medium text-ink transition-colors placeholder:text-muted hover:border-green aria-invalid:border-danger aria-invalid:bg-danger-100";

/** The same input in the smaller dashboard size. */
export const compactControlClass =
  "block h-10 w-full rounded-lg scroll-mb-12 border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors placeholder:text-muted hover:border-green aria-invalid:border-danger aria-invalid:bg-danger-100";

const compactButton = "h-10 min-w-0 cursor-pointer shape-pill px-4 text-sm font-bold transition-colors duration-300";

/** Dashboard buttons: `main` for the one thing to do, `plain` for everything beside it. */
export const compactButtonClass = {
  main: `${compactButton} bg-yellow text-on-accent hover:bg-green hover:text-white data-[hovered=true]:bg-green data-[hovered=true]:text-white`,
  plain: `${compactButton} bg-mist text-ink hover:bg-line data-[hovered=true]:bg-line`,
  outline: `${compactButton} border border-line bg-surface text-ink hover:bg-mist data-[hovered=true]:bg-mist`,
};
