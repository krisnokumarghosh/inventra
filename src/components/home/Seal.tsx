import { PackageCheck } from "lucide-react";

/** Slowly turning round stamp. Decorative. */
export default function Seal({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`grid size-52 place-items-center rounded-full border border-line/70 bg-surface text-green shadow-lg max-md:size-32 ${className}`}>
      <svg viewBox="0 0 200 200" className="col-start-1 row-start-1 size-full animate-turn">
        <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path id="seal-path" d="M100 100m-70 0a70 70 0 1 1 140 0a70 70 0 1 1-140 0" fill="none" />
        <text fontSize="16.5" textLength="432" className="fill-current font-sans font-bold">
          <textPath href="#seal-path">EVERY UNIT ACCOUNTED FOR • EVERY WAREHOUSE •</textPath>
        </text>
      </svg>
      <PackageCheck strokeWidth={1.25} className="col-start-1 row-start-1 size-18 max-md:size-11" />
    </div>
  );
}
