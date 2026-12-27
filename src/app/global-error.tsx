"use client";

import "./globals.css";
import ErrorPage from "@/app/error";
import { fontVariables } from "@/lib/fonts";

/** Used when the root layout itself fails, so it brings its own <html>, fonts and styles. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper font-sans text-lg font-medium text-ink">
        <title>Something went wrong — Inventra</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
