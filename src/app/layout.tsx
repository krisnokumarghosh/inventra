import type { Metadata } from "next";
import "./globals.css";
import InventraToasts from "@/components/ui/InventraToasts";
import { fontVariables } from "@/lib/fonts";
<<<<<<< HEAD
import { THEME_INIT_SCRIPT } from "@/lib/theme";
=======
import { THEME_SCRIPT } from "@/lib/theme";
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4

export const metadata: Metadata = {
  title: "Inventra — Inventory management, clearly",
  description:
    "Inventra is a multi-tenant inventory platform for organizations that need accurate stock, reliable purchasing and fulfillment, and financial clarity from one connected system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
<<<<<<< HEAD
    /* The theme script sets .dark and data-theme before hydration to prevent a theme flash. */
    <html lang="en" suppressHydrationWarning className={`${fontVariables} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
=======
    // The theme script sets `data-theme` on <html> before React loads.
    <html lang="en" suppressHydrationWarning className={`${fontVariables} h-full antialiased`}>
      <head>
        {/* Runs before the first paint, so a dark page never flashes light. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
      </head>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col overflow-x-clip bg-paper font-sans text-lg font-medium text-ink transition-colors duration-300"
      >
        <InventraToasts />
        {children}
      </body>
    </html>
  );
}
