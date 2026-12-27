import type { Metadata } from "next";
import "./globals.css";
import InventraToasts from "@/components/ui/InventraToasts";
import { fontVariables } from "@/lib/fonts";
import { THEME_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Inventra — Inventory management, clearly",
  description:
    "Inventra is a multi-tenant inventory platform for organizations that need accurate stock, reliable purchasing and fulfillment, and financial clarity from one connected system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets `data-theme` on <html> before React loads.
    <html lang="en" suppressHydrationWarning className={`${fontVariables} h-full antialiased`}>
      <head>
        {/* Runs before the first paint, so a dark page never flashes light. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col overflow-x-clip bg-paper font-sans text-lg font-medium text-ink"
      >
        <InventraToasts />
        {children}
      </body>
    </html>
  );
}
