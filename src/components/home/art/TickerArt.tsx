import type { ReactNode } from "react";

const TICKER_ICONS: Record<string, { bg: string; ink: string; art: ReactNode }> = {
  ledger: {
    bg: "var(--color-green)",
    ink: "#fff",
    art: (
      <>
        <rect x="24" y="72" width="80" height="10" rx="1" fill="currentColor" opacity=".5" />
        <rect x="24" y="90" width="56" height="10" rx="1" fill="currentColor" opacity=".5" />
        <rect x="24" y="28" width="26" height="34" rx="2" fill="currentColor" />
        <rect x="56" y="38" width="26" height="24" rx="2" fill="currentColor" opacity=".7" />
        <rect x="88" y="22" width="16" height="40" rx="2" fill="currentColor" opacity=".45" />
      </>
    ),
  },
  warehouse: {
    bg: "var(--color-caramel)",
    ink: "var(--color-on-accent)",
    art: (
      <>
        <path d="M18 58 64 28l46 30v44H18V58Z" fill="currentColor" opacity=".22" />
        <path d="M24 60 64 34l40 26v36H24V60Z" fill="none" stroke="currentColor" strokeWidth="4" />
        <rect x="50" y="70" width="28" height="26" fill="currentColor" />
        <path d="M64 34v26" stroke="currentColor" strokeWidth="4" />
      </>
    ),
  },
  purchase: {
    bg: "var(--color-forest)",
    ink: "#fff",
    art: (
      <>
        <rect
          x="32"
          y="18"
          width="64"
          height="82"
          rx="3"
          fill="currentColor"
          opacity=".2"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M44 42h40M44 58h40M44 74h22" stroke="currentColor" strokeWidth="4" />
        <circle cx="88" cy="86" r="20" fill="currentColor" />
        <path d="m79 86 6 6 12-13" stroke="var(--color-forest)" strokeWidth="4" fill="none" />
      </>
    ),
  },
  fulfillment: {
    bg: "var(--color-lime)",
    ink: "var(--color-on-accent)",
    art: (
      <>
        <path
          d="M64 20 104 40v44L64 104 24 84V40L64 20Z"
          fill="currentColor"
          opacity=".22"
        />
        <path
          d="M64 20 104 40v44L64 104 24 84V40L64 20Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M24 40l40 20 40-20M64 60v44" stroke="currentColor" strokeWidth="4" />
        <path d="M84 62l10 8-10 8" stroke="currentColor" strokeWidth="4" fill="none" />
      </>
    ),
  },
  valuation: {
    bg: "var(--color-yellow)",
    ink: "var(--color-on-accent)",
    art: (
      <>
        <ellipse cx="64" cy="38" rx="34" ry="13" fill="currentColor" opacity=".3" />
        <path
          d="M30 38v18c0 7 15 13 34 13s34-6 34-13V38"
          fill="currentColor"
          opacity=".2"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          d="M30 58v18c0 7 15 13 34 13s34-6 34-13V58"
          fill="currentColor"
          opacity=".2"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          d="M58 48h12M64 42v26M57 63c2 3 5 4 8 4 4 0 7-2 7-5 0-6-14-4-14-10 0-3 3-5 7-5 3 0 6 1 7 3"
          stroke="currentColor"
          strokeWidth="3.5"
          fill="none"
        />
      </>
    ),
  },
  reorder: {
    bg: "var(--color-sand)",
    ink: "var(--color-ink)",
    art: (
      <>
        <path d="M22 92h84" stroke="currentColor" strokeWidth="4" />
        <rect x="28" y="64" width="16" height="28" fill="currentColor" opacity=".4" />
        <rect x="52" y="46" width="16" height="46" fill="currentColor" opacity=".55" />
        <rect x="76" y="24" width="16" height="68" fill="currentColor" />
        <path d="M28 46 60 22l36 8" stroke="currentColor" strokeWidth="4" fill="none" />
        <circle cx="96" cy="30" r="6" fill="currentColor" />
      </>
    ),
  },
  expiry: {
    bg: "var(--color-green-400)",
    ink: "#fff",
    art: (
      <>
        <circle
          cx="64"
          cy="64"
          r="42"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          opacity=".5"
        />
        <circle
          cx="64"
          cy="64"
          r="42"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeDasharray="198 264"
        />
        <path d="M64 40v26l18 12" stroke="currentColor" strokeWidth="5" fill="none" />
        <circle cx="64" cy="64" r="5" fill="currentColor" />
      </>
    ),
  },
  roles: {
    bg: "var(--color-lime-100)",
    ink: "var(--color-ink)",
    art: (
      <>
        <path
          d="M64 18 100 32v30c0 24-15 38-36 46-21-8-36-22-36-46V32l36-14Z"
          fill="currentColor"
          opacity=".22"
        />
        <path
          d="M64 18 100 32v30c0 24-15 38-36 46-21-8-36-22-36-46V32l36-14Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="m48 64 11 11 22-24" stroke="currentColor" strokeWidth="5" fill="none" />
      </>
    ),
  },
  audit: {
    bg: "var(--color-forest)",
    ink: "#fff",
    art: (
      <>
        <rect
          x="24"
          y="22"
          width="80"
          height="84"
          rx="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M38 42h36M38 58h52M38 74h52M38 90h28" stroke="currentColor" strokeWidth="4" />
        <rect x="72" y="34" width="22" height="14" fill="var(--color-sand)" />
        <rect x="72" y="82" width="10" height="10" fill="var(--color-lime)" />
      </>
    ),
  },
};

export const TICKER_ITEMS = [
  { key: "ledger", name: "Stock Ledger", meta: "Live balances & movements" },
  { key: "warehouse", name: "Multi-Warehouse", meta: "Bins, locations & visibility" },
  { key: "purchase", name: "Purchase Orders", meta: "Requisitions & partial GRN" },
  { key: "fulfillment", name: "Sales & Fulfillment", meta: "Reserve, pick & dispatch" },
  { key: "valuation", name: "FIFO & WAC", meta: "Cost layers & COGS" },
  { key: "reorder", name: "Reorder Signals", meta: "Min / max stock rules" },
  { key: "expiry", name: "Batch & Expiry", meta: "Quarantine & restrictions" },
  { key: "roles", name: "Roles & Audit", meta: "RBAC & full activity trail" },
  { key: "audit", name: "Approvals", meta: "Workflow & sign-off history" },
] as const;

export function TickerArt({ kind }: { kind: string }) {
  const icon = TICKER_ICONS[kind] ?? TICKER_ICONS.ledger;
  return (
    <svg viewBox="0 0 128 128" role="img" aria-hidden="true">
      <rect width="128" height="128" rx="24" fill={icon.bg} />
      <g color={icon.ink}>{icon.art}</g>
    </svg>
  );
}
