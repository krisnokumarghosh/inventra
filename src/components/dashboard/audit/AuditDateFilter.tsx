"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Field from "@/components/ui/Field";
import { isDay } from "@/lib/audit";
import { listQuery } from "@/lib/list";
import { compactControlClass } from "@/lib/styles";

/** From and to days. They live in the address with the other filters. Days are read in the organization's time zone on the server. */
export default function AuditDateFilter({ filter }: { filter: Record<string, string> }) {
  const [from, setFrom] = useState(filter.from);
  const [to, setTo] = useState(filter.to);
  /** The days these boxes last put in the address. */
  const [applied, setApplied] = useState({ from: filter.from, to: filter.to });
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  // The address also changes from outside, such as by "Clear filters". The boxes then show what the address says.
  if (!pending && (filter.from !== applied.from || filter.to !== applied.to)) {
    setApplied({ from: filter.from, to: filter.to });
    setFrom(filter.from);
    setTo(filter.to);
  }

  const reversed = isDay(from) && isDay(to) && from > to;

  function apply(changes: Record<string, string>) {
    // Both days are sent, so a second pick made while the first is loading keeps the first.
    const next = { ...filter, from, to, ...changes, page: "" };
    setApplied({ from: next.from, to: next.to });
    startTransition(() => router.replace(pathname + listQuery(next), { scroll: false }));
  }

  return (
    <div role="group" aria-label="Date range" className="flex flex-wrap gap-2">
      <div className="w-44 max-md:flex-1">
        <Field compact name="from" label="From" error={reversed ? "The first day must be on or before the last day." : undefined}>
          <input
            id="from"
            type="date"
            max={isDay(to) ? to : undefined}
            value={from}
            aria-invalid={reversed}
            aria-describedby="from-message"
            onChange={(event) => {
              setFrom(event.target.value);
              if (event.target.value === "" || isDay(event.target.value)) apply({ from: event.target.value });
            }}
            className={compactControlClass}
          />
        </Field>
      </div>
      <div className="w-44 max-md:flex-1">
        <Field compact name="to" label="To">
          <input
            id="to"
            type="date"
            min={isDay(from) ? from : undefined}
            value={to}
            aria-invalid={reversed}
            aria-describedby="to-message"
            onChange={(event) => {
              setTo(event.target.value);
              if (event.target.value === "" || isDay(event.target.value)) apply({ to: event.target.value });
            }}
            className={compactControlClass}
          />
        </Field>
      </div>
    </div>
  );
}
