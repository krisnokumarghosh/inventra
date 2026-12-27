import type { ReactNode } from "react";
import { Link, Spinner } from "@heroui/react";
import { ArrowRight } from "lucide-react";

/** `fill` is the colour that floods the pill on hover, `chip` the smaller pill behind the arrow. */
const TONES = {
<<<<<<< HEAD
  yellow: { root: "bg-yellow text-on-accent hover:text-white", fill: "bg-green-400", chip: "bg-white text-on-accent" },
  white: { root: "bg-white text-on-accent hover:text-on-accent ring-1 ring-inset ring-black/5", fill: "bg-yellow", chip: "bg-green text-white" },
  dark: { root: "bg-forest text-white hover:text-white ring-1 ring-inset ring-white/12", fill: "bg-green", chip: "bg-white text-on-accent" },
  lime: { root: "bg-lime text-on-accent hover:text-white", fill: "bg-forest", chip: "bg-white text-on-accent" },
  caramel: { root: "bg-caramel-fill text-white hover:text-white", fill: "bg-forest", chip: "bg-white text-on-accent" },
  outline: { root: "border border-ink/80 bg-surface text-ink hover:border-forest hover:text-white", fill: "bg-forest", chip: "bg-ink text-paper group-hover/pill:bg-white group-hover/pill:text-on-accent" },
=======
  yellow: { root: "bg-yellow text-ink hover:text-white", fill: "bg-green-400", chip: "bg-white text-ink" },
  white: { root: "theme-light bg-white text-ink hover:text-ink", fill: "bg-yellow", chip: "bg-green text-white" },
  dark: { root: "bg-ink text-white hover:text-white", fill: "bg-green", chip: "bg-white text-ink" },
  lime: { root: "bg-lime text-ink hover:text-white", fill: "bg-ink", chip: "bg-white text-ink" },
  caramel: { root: "bg-caramel-700 text-white hover:text-white", fill: "bg-ink", chip: "bg-white text-ink" },
  outline: { root: "border border-ink bg-white text-ink hover:text-white", fill: "bg-ink", chip: "theme-light bg-ink text-white group-hover/pill:bg-white group-hover/pill:text-ink" },
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
};

export type PillTone = keyof typeof TONES;

export function pillClass(tone: PillTone) {
  return `group/pill relative isolate inline-flex h-13 w-fit cursor-pointer items-center justify-between gap-3 overflow-hidden shape-pill py-1.5 pr-1.5 pl-5 text-lg leading-none font-bold whitespace-nowrap no-underline transition-colors duration-500 ease-ld hover:no-underline ${TONES[tone].root}`;
}

/** Label, hover fill and arrow. Put it inside anything that has `pillClass`. */
export function PillContent({ tone, pending, children }: { tone: PillTone; pending?: boolean; children: ReactNode }) {
  const { fill, chip } = TONES[tone];
  return (
    <>
      <span
        aria-hidden="true"
        className={`absolute top-1/2 right-6 -z-1 -mt-2 size-4 scale-0 rounded-full transition-transform duration-700 ease-ld group-hover/pill:scale-[90] ${fill}`}
      />
      <span>{children}</span>
      <span aria-hidden="true" className={`grid h-full w-12 shrink-0 place-items-center shape-pill transition-colors duration-500 ease-ld ${chip}`}>
        {pending ? (
          <Spinner size="sm" color="current" />
        ) : (
          <ArrowRight className="size-5 transition-transform duration-500 ease-ld group-hover/pill:translate-x-1" />
        )}
      </span>
    </>
  );
}

export default function PillLink({
  href,
  tone,
  onClick,
  className = "",
  children,
}: {
  href: string;
  tone: PillTone;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} onClick={onClick} className={`${pillClass(tone)} ${className}`}>
      <PillContent tone={tone}>{children}</PillContent>
    </Link>
  );
}
