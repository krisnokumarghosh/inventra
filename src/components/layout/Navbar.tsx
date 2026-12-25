"use client";

import { useEffect, useState } from "react";
import { Button, Link } from "@heroui/react";
import { useLenis } from "lenis/react";
import { AnimatePresence, useMotionValueEvent, useScroll } from "motion/react";
import MegaMenu from "@/components/layout/MegaMenu";
import PlusIcon from "@/components/ui/PlusIcon";

const navLinkClass =
  "group flex h-auto items-center rounded-none px-6 text-base text-ink uppercase no-underline hover:text-ink hover:no-underline max-md:px-3";

/** Letters roll up one after another on hover. */
function RollText({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span
        aria-hidden="true"
        className="flex h-[1.3em] overflow-hidden leading-[1.3] whitespace-pre"
      >
        {text.split("").map((char, i) => (
          <span
            key={i}
            className="transition-transform duration-500 ease-ld [text-shadow:0_1.3em_currentColor] group-hover:translate-y-[-1.3em]"
            style={{ transitionDelay: `${i * 15}ms` }}
          >
            {char}
          </span>
        ))}
      </span>
    </>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lenis = useLenis();
  const close = () => setOpen(false);
  const { scrollY } = useScroll();

  // Hide on the way down, bring back on the way up.
  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    setHidden(y > previous && y > 80);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [open, lenis]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-100 flex h-16.5 items-stretch justify-between border-b border-ink bg-paper transition-transform duration-500 ease-ld has-focus-visible:translate-y-0 ${hidden && !open ? "-translate-y-full" : ""}`}
      >
        <Link
          href={"/"}
          aria-label="Inventra home"
          className="flex h-auto items-center gap-1 rounded-none px-6 text-[1.25rem] leading-none font-semibold tracking-[-0.04em] text-ink no-underline hover:text-ink hover:no-underline max-md:px-4"
        >
          INVENTRA
          <PlusIcon className="size-4" />
        </Link>

        <div className="flex items-stretch">
          <Link href="/register" className={`${navLinkClass} max-md:hidden`}>
            <RollText text="Get started" />
          </Link>
          <Button
            variant="ghost"
            aria-expanded={open}
            aria-controls="mega-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onPress={() => setOpen((v) => !v)}
            className={`group relative grid h-auto w-16 min-w-0 place-items-center overflow-hidden rounded-none border-0 p-0 hover:text-white data-[hovered=true]:text-white ${open ? "bg-ink text-white hover:bg-ink data-[hovered=true]:bg-ink" : "bg-transparent text-ink hover:bg-transparent data-[hovered=true]:bg-transparent"}`}
          >
            <span aria-hidden="true" className="absolute inset-0 scale-0 bg-ink transition-transform duration-300 ease-ld group-hover:scale-100" />
            <span className={`relative transition-transform duration-500 ease-ld ${open ? "rotate-45" : ""}`}>
              <PlusIcon className="size-4.5" />
            </span>
          </Button>
        </div>
      </header>

      <AnimatePresence>{open && <MegaMenu onClose={close} />}</AnimatePresence>
    </>
  );
}
