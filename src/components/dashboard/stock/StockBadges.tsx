import type { StockLevel } from "@/lib/stock";

const LEVELS: Record<StockLevel, { label: string; tone: string }> = {
  ok: { label: "In stock", tone: "bg-green-100 text-green" },
  low: { label: "Low", tone: "bg-yellow text-on-accent" },
  out: { label: "Out of stock", tone: "bg-danger-100 text-danger" },
};

const BADGE = "inline-block rounded-full px-2.5 py-0.5 text-sm font-bold whitespace-nowrap";

/** How well a product is stocked, and whether some of it expires soon. */
export default function StockBadges({ level, expiring }: { level: StockLevel; expiring: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <span className={`${BADGE} ${LEVELS[level].tone}`}>{LEVELS[level].label}</span>
      {expiring && <span className={`${BADGE} bg-yellow-100 text-ink`}>Expires soon</span>}
    </span>
  );
}
