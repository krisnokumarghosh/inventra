"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@heroui/react";
import { Moon, Sun } from "lucide-react";
import { setTheme } from "@/lib/theme";

/** The theme lives on <html>, so every toggle on the page reads it from there. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.dataset.theme === "dark";

/** Switches between light and dark. Pass the size; the colour follows the text around it. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  return (
    <Button
      isIconOnly
      aria-label="Dark theme"
      aria-pressed={dark}
      onPress={() => setTheme(dark ? "light" : "dark")}
      className={`min-w-0 shrink-0 cursor-pointer rounded-lg bg-transparent text-current hover:bg-current/10 data-[hovered=true]:bg-current/10 ${className}`}
    >
      {/* CSS picks the icon, so it is right before React loads. */}
      <Moon aria-hidden="true" className="size-5 in-data-[theme=dark]:hidden" />
      <Sun aria-hidden="true" className="hidden size-5 in-data-[theme=dark]:block" />
    </Button>
  );
}
