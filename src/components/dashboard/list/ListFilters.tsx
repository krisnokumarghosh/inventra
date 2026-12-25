"use client";

import { useRef, useState, useTransition } from "react";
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
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const pathname = usePathname();

  const apply = (changes: Record<string, string>) => {
    clearTimeout(timer.current);
    startTransition(() => router.replace(pathname + listQuery({ ...filter, q: search.trim(), ...changes, page: "" }), { scroll: false }));
  };

  /** Waits until the typing stops, so not every letter asks the database. */
  function handleSearch(value: string) {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: value.trim() }), 300);
  }

  return (
    <div role="search" className="flex flex-wrap items-center gap-2">
      <SearchField aria-label={label} value={search} onChange={handleSearch} className="min-w-56 flex-1">
        <SearchField.Group className="h-10 rounded-lg border border-line bg-white shadow-none">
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
