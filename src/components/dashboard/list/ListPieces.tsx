import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import PageSize from "@/components/dashboard/list/PageSize";
import { PAGE_SIZE, listQuery } from "@/lib/list";

/** Padding of every cell in a dashboard list. */
export const CELL = "py-2.5 pr-4 last:pr-0";
const PAGE_LINK = "inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 font-bold transition-colors duration-300 hover:bg-green-50";

type Filter = Record<string, string>;

/** Column title that sorts the list, first up and then down. */
export function SortHeader({ label, column, filter, base, className = "" }: { label: string; column: string; filter: Filter; base: string; className?: string }) {
  const active = filter.sort === column;
  const descending = active && filter.dir === "desc";
  const Icon = descending ? ArrowDown : ArrowUp;

  return (
    <th scope="col" aria-sort={active ? (descending ? "descending" : "ascending") : undefined} className={`${CELL} font-semibold ${className}`}>
      <Link
        href={base + listQuery({ ...filter, sort: column, dir: active && !descending ? "desc" : "", page: "" })}
        className={`group/sort inline-flex items-center align-middle gap-1 in-[.text-right]:flex-row-reverse hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {label}
        <Icon aria-hidden="true" className={`size-3.5 transition-opacity duration-300 ${active ? "" : "opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100"}`} />
      </Link>
    </th>
  );
}

/** The number of results and, when there are more pages, the way to them. */
export function ListFooter({ total, page, pages, noun, filter, base }: { total: number; page: number; pages: number; noun: string; filter: Filter; base: string }) {
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-muted">
          {total} {total === 1 ? noun : `${noun}s`}
        </p>
        {/* The members list does not read the chosen size yet. */}
        {total > PAGE_SIZE && !base.endsWith("/members") && <PageSize firstPage={base + listQuery({ ...filter, page: "" })} />}
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-2">
          {page > 1 && (
            <Link href={base + listQuery({ ...filter, page: String(page - 1) })} className={PAGE_LINK}>
              <ChevronLeft aria-hidden="true" className="size-4" /> Back
            </Link>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={base + listQuery({ ...filter, page: String(page + 1) })} className={PAGE_LINK}>
              Next <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

/** Shown instead of an empty list. The children can offer a way out. */
export function EmptyList({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/50 p-8 text-center">
      <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-yellow text-on-accent shadow-xs">
        <Icon className="size-5" />
      </span>
      <h2 className="mt-4 font-bold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-balance text-muted">{text}</p>
      {children}
    </div>
  );
}

export const ClearFilters = ({ href }: { href: string }) => (
  <Link href={href} className="mt-4 text-sm font-bold text-green underline">
    Clear filters
  </Link>
);
