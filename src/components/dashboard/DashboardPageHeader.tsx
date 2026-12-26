import type { ReactNode } from "react";

/** Buttons for the page go in as children. */
export default function DashboardPageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
      <div className="min-w-0">
        <h1 className="type-large font-bold text-ink">{title}</h1>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      {children}
    </header>
  );
}
