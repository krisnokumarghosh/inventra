"use client";

import "./globals.css";
import ErrorPage from "@/app/error";
import { fontVariables } from "@/lib/fonts";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

/** Used when the root layout itself fails, so it brings its own <html>, fonts and styles. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fontVariables} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-paper font-sans text-lg font-medium text-ink">
        <title>Something went wrong — Inventra</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
