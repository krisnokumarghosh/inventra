"use client";

import { useState, type ReactNode } from "react";
import type { SerialOption } from "@/lib/serial";
import { compactControlClass } from "@/lib/styles";

type SerialPickerProps = {
  title: string;
  /** Said after "2 of 3 chosen". */
  note?: ReactNode;
  options: SerialOption[];
  /** Every chosen id, also those of other pickers. */
  chosen: string[];
  max: number;
  onChange: (ids: string[]) => void;
};

/** Ticks up to `max` serial numbers, with a search that also takes a scanner. */
export default function SerialPicker({ title, note, options, chosen, max, onChange }: SerialPickerProps) {
  const [search, setSearch] = useState("");
  const shown = options.filter((option) => option.serial.includes(search.trim().toUpperCase()));
  const count = options.filter((option) => chosen.includes(option.id)).length;

  return (
    <fieldset className="w-full">
      <legend className="font-bold wrap-anywhere">{title}</legend>
      <p aria-live="polite" className="text-muted">
        {count} of {max} chosen
        {note}
      </p>
      <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label={`Search serial numbers of ${title}`} placeholder="Search or scan" className={`${compactControlClass} mt-1.5`} />
      <ul data-lenis-prevent className="mt-1.5 max-h-48 scrollbar-thin overflow-y-auto border-y border-line">
        {shown.length === 0 && <li className="py-2 text-muted">No match.</li>}
        {shown.map((option) => (
          <li key={option.id}>
            <label className="flex cursor-pointer items-center gap-2 py-1.5 wrap-anywhere">
              <input
                type="checkbox"
                className="size-4 accent-green"
                checked={chosen.includes(option.id)}
                disabled={!chosen.includes(option.id) && count >= max}
                onChange={(event) => onChange(event.target.checked ? [...chosen, option.id] : chosen.filter((value) => value !== option.id))}
              />
              {option.serial}
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
