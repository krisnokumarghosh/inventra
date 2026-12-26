"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Field from "@/components/ui/Field";
import { isDay } from "@/lib/audit";
import { listQuery } from "@/lib/list";
import { compactControlClass } from "@/lib/styles";

/** From and to days. They live in the address with the other filters. Days are read in the organization's time zone on the server. */
export default function AuditDateFilter({ filter }: { filter: Record<string, string> }) {
  const [from, setFrom] = useState(filter.from);
  const [to, setTo] = useState(filter.to);
  const router = useRouter();
  const pathname = usePathname();

  const reversed = isDay(from) && isDay(to) && from > to;

  function apply(changes: Record<string, string>) {
    router.replace(pathname + listQuery({ ...filter, ...changes, page: "" }), { scroll: false });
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
