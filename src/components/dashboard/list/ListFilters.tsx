"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SearchField, Spinner } from "@heroui/react";
import { usePathname, useRouter } from "next/navigation";
import Dropdown, { type DropdownOption } from "@/components/ui/Dropdown";
import { listQuery } from "@/lib/list";

/** One dropdown. Its first option is the default and stays out of the address. */
export type FilterSelect = { name: string; label: string; options: DropdownOption[] };

type ListFiltersProps = { filter: Record<string, string>; label: string; placeholder: string; selects: FilterSelect[] };

/** Search and filters. They live in the address, so a filtered list can be refreshed or shared. */
export default function ListFilters({ filter, label, placeholder, selects }: ListFiltersProps) {
  const [search, setSearch] = useState(filter.q);
  /** The words this box last put in the address. */
  const [applied, setApplied] = useState(filter.q);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const pathname = usePathname();

  // The address also changes from outside, such as by "Clear filters". The box then shows what the address says.
  if (!pending && filter.q !== applied) {
    setApplied(filter.q);
    setSearch(filter.q);
  }

  const apply = (changes: Record<string, string>) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const q = changes.q ?? search.trim();
    setApplied(q);
    startTransition(() => router.replace(pathname + listQuery({ ...filter, ...changes, q, page: "" }), { scroll: false }));
  };

  // A search still waiting when the page is left must not bring it back.
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Waits until the typing stops, so not every letter asks the database. */
  function handleSearch(value: string) {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: value.trim() }), 300);
  }

  return (
    <div role="search" className="flex flex-wrap items-center gap-2">
      {/* Leaving the box searches at once, so a link clicked next is not undone by the wait. */}
      <SearchField aria-label={label} value={search} onChange={handleSearch} onBlur={() => timer.current !== undefined && apply({ q: search.trim() })} className="min-w-56 flex-1">
        <SearchField.Group className="h-10 rounded-lg border border-line bg-surface shadow-none">
          {pending ? <Spinner size="sm" color="current" className="ml-3" /> : <SearchField.SearchIcon className="text-ink" />}
          <SearchField.Input placeholder={placeholder} className="text-sm font-medium text-ink placeholder:text-muted" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      {selects.map(({ name, label: selectLabel, options }) => (
        <div key={name} className="w-44 max-md:flex-1">
          <Dropdown
            compact
            name={`filter-${name}`}
            label={selectLabel}
            value={filter[name] || options[0].value}
            options={options}
            onChange={(value) => apply({ [name]: value === options[0].value ? "" : value })}
          />
        </div>
      ))}
    </div>
  );
}
