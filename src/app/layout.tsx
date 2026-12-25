import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import InventraToasts from "@/components/ui/InventraToasts";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Inventra — Inventory management, clearly",
  description:
    "Inventra is a multi-tenant inventory platform for organizations that need accurate stock, reliable purchasing and fulfillment, and financial clarity from one connected system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col overflow-x-clip bg-paper font-sans text-base leading-[1.2] text-ink"
      >
        <InventraToasts />
        {children}
      </body>
    </html>
  );
}



