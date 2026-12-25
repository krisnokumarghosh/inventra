export type ShelfKind = "missing" | "broken" | "locked";

function Box({ x, y, width, height, className }: { x: number; y: number; width: number; height: number; className: string }) {
  return (
    <>
      <rect x={x} y={y} width={width} height={height} rx="5" className={className} />
      <rect x={x + width / 2 - 6} y={y} width="12" height="16" className="fill-ink/20" />
    </>
  );
}

/** A warehouse shelf. The middle spot on top shows what went wrong: an empty place, a tipped box or a locked one. */
export default function ShelfArt({ kind, className = "" }: { kind: ShelfKind; className?: string }) {
  return (
    <svg viewBox="0 0 320 224" aria-hidden="true" className={className}>
      <Box x={34} y={44} width={68} height={56} className="fill-caramel" />
      <Box x={222} y={36} width={64} height={64} className="fill-sand" />
      <Box x={34} y={140} width={88} height={60} className="fill-sand" />
      <Box x={132} y={156} width={56} height={44} className="fill-lime" />
      <Box x={198} y={134} width={88} height={66} className="fill-caramel" />

      {kind === "missing" && (
        <>
          <rect x="126" y="40" width="72" height="58" rx="5" strokeWidth="3" strokeDasharray="8 7" className="fill-none stroke-yellow" />
          <text x="162" y="80" textAnchor="middle" fontSize="32" className="fill-yellow font-sans font-bold">
            ?
          </text>
        </>
      )}
      {kind === "broken" && (
        <g transform="rotate(-24 128 100)">
          <Box x={128} y={42} width={72} height={58} className="fill-yellow" />
        </g>
      )}
      {kind === "locked" && (
        <>
          <rect x="126" y="42" width="72" height="58" rx="5" className="fill-yellow" />
          <path d="M153 69v-6a9 9 0 0 1 18 0v6" strokeWidth="4" className="fill-none stroke-ink" />
          <rect x="147" y="68" width="30" height="22" rx="4" className="fill-ink" />
        </>
      )}

      <path d="M16 8v212M304 8v212M10 103h300M10 203h300" strokeWidth="7" strokeLinecap="round" className="fill-none stroke-current" />
    </svg>
  );
}
