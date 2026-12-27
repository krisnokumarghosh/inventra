"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { PAGE_SIZE, PAGE_SIZES, PAGE_SIZE_COOKIE } from "@/lib/list";

// The cookie only changes through this control, which tells every reader.
const readers = new Set<() => void>();
const subscribe = (reader: () => void) => {
  readers.add(reader);
  return () => void readers.delete(reader);
};
const chosen = () => Number(document.cookie.match(new RegExp(`(?:^|; )${PAGE_SIZE_COOKIE}=(\\d+)`))?.[1]);

/** How many rows every list shows. Kept in a cookie for a year; `firstPage` is this list without a page number. */
export default function PageSize({ firstPage }: { firstPage: string }) {
  const router = useRouter();
  const size = useSyncExternalStore(subscribe, chosen, () => PAGE_SIZE);

  return (
    <label className="flex items-center gap-2 text-muted">
      Rows
      <select
        value={PAGE_SIZES.includes(size) ? size : PAGE_SIZE}
        onChange={(event) => {
          document.cookie = `${PAGE_SIZE_COOKIE}=${event.target.value}; path=/; max-age=31536000; samesite=lax`;
          readers.forEach((reader) => reader());
          router.replace(firstPage, { scroll: false });
          router.refresh();
        }}
        className="h-8 rounded-lg border border-line bg-paper px-2 font-bold text-ink"
      >
        {PAGE_SIZES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
}
