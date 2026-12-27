"use client";

import Link from "next/link";
import { Tabs } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import StockTable from "@/components/dashboard/home/StockTable";
import type { StockItem } from "@/lib/stock";
import { compactButtonClass } from "@/lib/styles";

type Tab = { id: string; label: string; count?: number; items: StockItem[]; empty: string };

/**
 * A short stock table per tab. `base` is the address of the stock page.
 * It takes data, not ready-made tables: HeroUI copies what is inside Tabs, and server-rendered parts get lost in that copy.
 */
export default function StockTabs({ tabs, base }: { tabs: Tab[]; base: string }) {
  return (
    <Tabs className="gap-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs.ListContainer className="max-w-full rounded-lg bg-green-50">
          <Tabs.List aria-label="Stock">
            {tabs.map(({ id, label, count }) => (
              <Tabs.Tab key={id} id={id} className="h-7.5 w-auto gap-1.5 rounded-md px-3 text-sm font-bold whitespace-nowrap text-muted data-[selected=true]:text-ink max-md:h-10 max-md:px-2.5">
                {label}
                {Boolean(count) && <span className="rounded-full bg-green-100 px-1.5 text-xs leading-5 text-ink tabular-nums">{count}</span>}
                <Tabs.Indicator className="rounded-md bg-surface-raised shadow-xs" />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        <Link href={base} className={`${compactButtonClass.outline} inline-flex items-center gap-2`}>
          Open stock <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {tabs.map(({ id, items, empty }) => (
        <Tabs.Panel key={id} id={id} className="mt-4 p-0">
          <StockTable items={items} base={base} empty={empty} />
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
