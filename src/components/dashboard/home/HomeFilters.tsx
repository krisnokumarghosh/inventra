"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button, Spinner } from "@heroui/react";
import Dropdown from "@/components/ui/Dropdown";
import { listQuery } from "@/lib/list";
import { shiftDay, type Overview } from "@/lib/overview";
import { compactButtonClass, compactControlClass } from "@/lib/styles";

const PRESETS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "3 months" },
];

type HomeFiltersProps = Pick<Overview, "from" | "to" | "warehouse" | "warehouses"> & { today: string };

/** The period and warehouse of the dashboard's numbers. They live in the address. */
export default function HomeFilters({ from, to, today, warehouse, warehouses }: HomeFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const href = (changes: Record<string, string>) => pathname + listQuery({ from, to, warehouse, ...changes });
  const go = (changes: Record<string, string>) => startTransition(() => router.replace(href(changes), { scroll: false }));

  function apply(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    go({ from: String(data.get("from")), to: String(data.get("to")) });
  }

  return (
    <div className="flex flex-wrap items-end gap-3 text-sm">
      <div className="w-52 max-sm:w-full">
        <Dropdown
          compact
          name="home-warehouse"
          label="Warehouse"
          value={warehouse || "all"}
          options={[{ value: "all", label: "All warehouses" }, ...warehouses.map(({ id, name }) => ({ value: id, label: name }))]}
          onChange={(value) => go({ warehouse: value === "all" ? "" : value })}
        />
      </div>

      {/* The key puts the new dates in the boxes after a preset is chosen. */}
      <form key={`${from}${to}`} onSubmit={apply} className="flex flex-wrap items-end gap-2 max-sm:w-full">
        <label className="flex-1">
          <span className="mb-1 block font-bold">From</span>
          <input type="date" name="from" required defaultValue={from} max={today} className={compactControlClass} />
        </label>
        <label className="flex-1">
          <span className="mb-1 block font-bold">To</span>
          <input type="date" name="to" required defaultValue={to} max={today} className={compactControlClass} />
        </label>
        <Button type="submit" isDisabled={pending} className={compactButtonClass.outline}>
          Apply
        </Button>
      </form>

      <ul aria-label="Quick periods" className="flex h-10 items-center gap-1">
        {PRESETS.map(({ days, label }) => {
          const start = shiftDay(today, 1 - days);
          const current = from === start && to === today;
          return (
            <li key={days}>
              <Link
                href={href({ from: start, to: today })}
                replace
                scroll={false}
                aria-current={current ? "true" : undefined}
                className={`block rounded-lg px-3 py-2 font-bold ${current ? "bg-green-100" : "hover:bg-green-50"}`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      {pending && <Spinner size="sm" aria-label="Loading" className="mb-2.5" />}
    </div>
  );
}
