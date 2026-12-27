"use client";

import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { ACTIVITY_DAYS, fillDays, type Overview } from "@/lib/overview";

const RANGES = [
  { days: ACTIVITY_DAYS, label: "Last 3 months", short: "3 months" },
  { days: 30, label: "Last 30 days", short: "30 days" },
  { days: 7, label: "Last 7 days", short: "7 days" },
];

const SERIES = [
  { key: "in", label: "Stock in", color: "var(--color-green-text)" },
  { key: "out", label: "Stock out", color: "var(--color-caramel)" },
] as const;

/** The chart is drawn in this box and stretched to the space there is. */
const WIDTH = 1000;
const HEIGHT = 100;
const TICKS = 6;

const dayText = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(new Date(date));

/** How often stock came in and went out, day by day. */
export default function ActivityChart({ today, activity }: Pick<Overview, "today" | "activity">) {
  const [range, setRange] = useState(ACTIVITY_DAYS);
  const [active, setActive] = useState<number | null>(null);

  const days = fillDays({ today, activity }, range);
  const last = days.length - 1;
  // Even, so the line halfway is a whole number too.
  const top = Math.max(4, Math.ceil(Math.max(...days.flatMap((day) => [day.in, day.out])) / 2) * 2);
  const isEmpty = days.every((day) => day.in + day.out === 0);
  const day = active === null ? null : days[active];

  /** A smooth line through every day. It never goes above or below the real numbers. */
  const line = (key: "in" | "out") => {
    const points = days.map((item, i) => [(i / last) * WIDTH, HEIGHT - (item[key] / top) * HEIGHT]);
    return points.map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [previousX, previousY] = points[i - 1];
      const middle = (previousX + x) / 2;
      return `C${middle},${previousY} ${middle},${y} ${x},${y}`;
    }).join("");
  };

  const ticks = range === 7 ? days.map((_, i) => i) : Array.from({ length: TICKS }, (_, i) => Math.round(((i + 0.5) / TICKS) * last));
  const place = (index: number) => `${(index / last) * 100}%`;

  function handleKeyDown(event: React.KeyboardEvent) {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, (active ?? last) + step)));
  }

  return (
    <section aria-labelledby="activity-title" className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-xs transition-colors duration-300 max-md:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="activity-title" className="font-bold">
            Stock activity
          </h2>
          <p className="mt-0.5 text-sm text-muted">Number of times stock was added or taken out, per day</p>
        </div>
        <ToggleButtonGroup
          aria-label="Period"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[String(range)]}
          onSelectionChange={(keys) => {
            setRange(Number([...keys][0]));
            setActive(null);
          }}
          className="overflow-hidden rounded-lg border border-line max-md:w-full"
        >
          {RANGES.map(({ days: value, label, short }) => (
            <ToggleButton
              key={value}
              id={String(value)}
              aria-label={label}
              className="h-8 min-w-0 cursor-pointer rounded-none border-l border-line bg-surface px-3.5 text-sm font-bold text-ink first:border-l-0 hover:bg-green-50 data-[selected=true]:bg-green-100 max-md:h-10 max-md:flex-1"
            >
              <span className="max-md:hidden">{label}</span>
              <span className="md:hidden">{short}</span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>

      <ul className="mt-4 flex gap-4 text-sm">
        {SERIES.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-xs" style={{ backgroundColor: color }} /> {label}
          </li>
        ))}
      </ul>

      <div className="relative mt-4 mr-3 ml-7 h-52">
        {[1, 0.5, 0].map((part) => (
          <div key={part} aria-hidden="true" className="absolute inset-x-0 border-t border-line/60" style={{ top: `${(1 - part) * 100}%` }}>
            <span className="absolute top-0 right-full mr-2 -translate-y-1/2 text-xs text-muted tabular-nums">{top * part}</span>
          </div>
        ))}

        {isEmpty ? (
          <p className="absolute inset-0 grid place-items-center text-center text-sm text-balance text-muted">No stock came in or went out in this period.</p>
        ) : (
          <div
            role="group"
            tabIndex={0}
            aria-label="Chart. Use the left and right arrow keys to read it day by day."
            onKeyDown={handleKeyDown}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            onPointerMove={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              setActive(Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last))));
            }}
            className="absolute inset-0"
          >
            <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible">
              {SERIES.map(({ key, color }) => (
                <g key={key}>
                  <linearGradient id={`fill-${key}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.45" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.05" />
                  </linearGradient>
                  <path d={`${line(key)}V${HEIGHT}H0Z`} fill={`url(#fill-${key})`} />
                  <path d={line(key)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </g>
              ))}
            </svg>

            {day && active !== null && (
              <>
                <span aria-hidden="true" className="absolute inset-y-0 w-px bg-ink/40" style={{ left: place(active) }} />
                {SERIES.map(({ key, color }) => (
                  <span
                    key={key}
                    aria-hidden="true"
                    className="absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface"
                    style={{ left: place(active), top: `${(1 - day[key] / top) * 100}%`, backgroundColor: color }}
                  />
                ))}
                <div
                  role="status"
                  className={`pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm whitespace-nowrap shadow-lg ${active > last / 2 ? "-translate-x-full -ml-3" : "ml-3"}`}
                  style={{ left: place(active) }}
                >
                  <p className="text-muted">{dayText(day.date, { dateStyle: "medium" })}</p>
                  {SERIES.map(({ key, label, color }) => (
                    <p key={key} className="mt-1 flex items-center gap-2">
                      <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ backgroundColor: color }} />
                      <strong className="tabular-nums">{day[key]}</strong> <span className="text-muted">{label}</span>
                    </p>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div aria-hidden="true" className="relative mt-2 mr-3 ml-7 h-4 text-xs text-muted">
        {ticks.map((index) => (
          <span key={index} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: place(index) }}>
            {dayText(days[index].date, range === 7 ? { weekday: "short" } : { month: "short", day: "numeric" })}
          </span>
        ))}
      </div>
    </section>
  );
}
