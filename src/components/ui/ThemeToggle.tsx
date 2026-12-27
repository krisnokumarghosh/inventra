"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@heroui/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { EASE_OUT } from "@/lib/styles";
import { THEME_STORAGE_KEY, applyTheme, readDomTheme, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(callback: () => void) {
  listeners.add(callback);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    if (event.newValue === "light" || event.newValue === "dark") {
      applyTheme(event.newValue, false);
      notify();
    }
  };

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = (event: MediaQueryListEvent) => {
    try {
      if (localStorage.getItem(THEME_STORAGE_KEY)) return;
    } catch {
      // Ignore storage access errors and follow system changes.
    }
    applyTheme(event.matches ? "dark" : "light", false);
    notify();
  };

  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onSystem);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onSystem);
  };
}

function getServerSnapshot(): Theme | null {
  return null;
}

type ThemeToggleProps = {
  /** `nav` matches the public navbar pills; `compact` fits the dashboard header. */
  variant?: "nav" | "compact";
  /** True when rendered on a dark surface such as the open mega menu. */
  onDark?: boolean;
  className?: string;
};

/** Accessible light / dark mode switch with smooth icon transition and persisted preference. */
export default function ThemeToggle({ variant = "compact", onDark = false, className = "" }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, readDomTheme, getServerSnapshot);
  const reduced = useReducedMotion();
  const isDark = theme === "dark";
  const label = theme === null ? "Toggle color theme" : isDark ? "Switch to light mode" : "Switch to dark mode";

  function toggle() {
    const next: Theme = readDomTheme() === "dark" ? "light" : "dark";
    const commit = () => {
      applyTheme(next, true);
      notify();
    };

    const canTransition =
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (canTransition) {
      (document as Document & { startViewTransition: (cb: () => void) => unknown }).startViewTransition(commit);
    } else {
      commit();
    }
  }

  const baseClass =
    variant === "nav"
      ? onDark
        ? "grid h-11.5 w-11.5 min-w-0 cursor-pointer place-items-center shape-pill border border-white/25 bg-white/10 p-0 text-white transition-colors duration-300 hover:bg-white/20 data-[hovered=true]:bg-white/20"
        : "grid h-11.5 w-11.5 min-w-0 cursor-pointer place-items-center shape-pill border border-line/80 bg-mist/90 p-0 text-ink transition-colors duration-300 hover:bg-line data-[hovered=true]:bg-line"
      : "grid size-8 min-w-0 cursor-pointer place-items-center rounded-lg border border-line/70 bg-surface p-0 text-ink transition-colors duration-300 hover:bg-green-50 data-[hovered=true]:bg-green-50 max-lg:size-9";

  return (
    <Button
      variant="ghost"
      isIconOnly
      aria-label={label}
      aria-pressed={theme === null ? undefined : isDark}
      onPress={toggle}
      className={`${baseClass} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme ?? "pending"}
          initial={reduced ? false : { rotate: -35, scale: 0.72, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={reduced ? undefined : { rotate: 35, scale: 0.72, opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.22, ease: EASE_OUT }}
          className="grid place-items-center"
        >
          {isDark ? (
            <Sun aria-hidden="true" className={variant === "nav" ? "size-5 text-yellow" : "size-4 text-yellow"} />
          ) : (
            <Moon aria-hidden="true" className={variant === "nav" ? "size-5" : "size-4"} />
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
