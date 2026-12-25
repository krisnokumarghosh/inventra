"use client";

import { usePathname } from "next/navigation";
import Bone from "@/components/ui/Bone";
import { dashboardPath } from "@/lib/dashboard-menu";
import { PRODUCT_EDITORS } from "@/lib/product";
import { STOCK_EDITORS } from "@/lib/stock";
import { SUPPLIER_EDITORS } from "@/lib/supplier";
import { WAREHOUSE_EDITORS } from "@/lib/warehouse";
import type { MemberRole } from "@/generated/prisma/enums";

type Shape = (props: { buttons: number }) => React.JSX.Element;

/** The list and the details of each section, and how many buttons its editors get. */
const SECTIONS: Record<string, { list: Shape; details?: Shape; editors: MemberRole[]; buttons: number }> = {
  products: { list: ListSkeleton, details: DetailsSkeleton, editors: PRODUCT_EDITORS, buttons: 2 },
  stock: { list: StockSkeleton, details: StockDetailsSkeleton, editors: STOCK_EDITORS, buttons: 1 },
  adjustments: { list: ListSkeleton, editors: STOCK_EDITORS, buttons: 1 },
  warehouses: { list: ListSkeleton, editors: WAREHOUSE_EDITORS, buttons: 1 },
  suppliers: { list: ListSkeleton, details: SupplierDetailsSkeleton, editors: SUPPLIER_EDITORS, buttons: 1 },
};

const times = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Stands in for a dashboard page while it loads, in the shape of the page that is on its way. */
export default function DashboardSkeleton() {
  // "/dashboard/owner/products/123" gives section "products" and id "123".
  const [, , role, section, id] = usePathname().split("/");
  const known = SECTIONS[section];
  const Shape = !section ? HomeSkeleton : ((id ? known?.details : known?.list) ?? SectionSkeleton);
  // The address holds the role's folder, such as "owner".
  const buttons = known?.editors.some((editor) => dashboardPath(editor).endsWith(`/${role}`)) ? known.buttons : 0;

  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col">
      <Shape buttons={buttons} />
    </div>
  );
}

function HeaderSkeleton({ buttons = 0 }: { buttons?: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Bone className="h-7 w-44" />
        <Bone className="mt-1.5 h-4 w-56" />
      </div>
      <div className="flex gap-2">
        {times(buttons).map((i) => (
          <Bone key={i} className="h-10 w-30 rounded-full" />
        ))}
      </div>
    </div>
  );
}

/** Photo, two lines of text and a price: the shape of one product. */
function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="divide-y divide-line border-t border-line">
      {times(rows).map((i) => (
        <div key={i} className="flex items-center gap-3 py-2.5">
          <Bone className="size-11" />
          <div className="flex-1">
            <Bone className="h-4 w-40 max-w-full" />
            <Bone className="mt-1.5 h-3.5 w-20" />
          </div>
          <Bone className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mt-6 grid grid-cols-3 gap-4 max-sm:gap-2">
        {times(3).map((i) => (
          <Bone key={i} className="h-26 rounded-2xl" />
        ))}
      </div>
      <div className="mt-9 grid grid-cols-[1fr_20rem] items-start gap-12 max-lg:grid-cols-1 max-lg:gap-9">
        <div>
          <Bone className="mb-3 h-6 w-36" />
          <RowsSkeleton rows={5} />
        </div>
        <div>
          <Bone className="mb-3 h-6 w-36" />
          <div className="divide-y divide-line border-t border-line">
            {times(4).map((i) => (
              <div key={i} className="flex justify-between py-3.5">
                <Bone className="h-4 w-20" />
                <Bone className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function ListSkeleton({ buttons }: { buttons: number }) {
  return (
    <>
      <HeaderSkeleton buttons={buttons} />
      <div className="mt-6 mb-4 flex flex-wrap gap-2">
        <Bone className="h-10 min-w-56 flex-1" />
        <Bone className="h-10 w-48 max-md:flex-1" />
        <Bone className="h-10 w-40 max-md:flex-1" />
      </div>
      <Bone className="my-2.5 h-4 w-20" />
      <RowsSkeleton rows={8} />
    </>
  );
}

function DetailsSkeleton({ buttons }: { buttons: number }) {
  return (
    <>
      <Bone className="mb-3 h-5 w-28" />
      <HeaderSkeleton buttons={buttons} />
      <div className="mt-6 grid grid-cols-[18rem_1fr] items-start gap-8 max-lg:grid-cols-1">
        <Bone className="aspect-square w-full rounded-2xl max-lg:max-w-72" />
        <div className="grid grid-cols-3 gap-x-6 max-md:grid-cols-2">
          {times(9).map((i) => (
            <div key={i} className="border-t border-line py-3">
              <Bone className="h-4 w-20" />
              <Bone className="mt-1.5 h-4 w-28 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** The numbers on top, in one row. */
function TilesSkeleton({ count, className }: { count: number; className: string }) {
  return (
    <div className={`grid gap-3 max-md:grid-cols-2 max-md:gap-2 ${className}`}>
      {times(count).map((i) => (
        <Bone key={i} className="h-20 rounded-2xl" />
      ))}
    </div>
  );
}

function StockSkeleton({ buttons }: { buttons: number }) {
  return (
    <>
      <HeaderSkeleton buttons={buttons} />
      <TilesSkeleton count={4} className="mt-6 grid-cols-4" />
      <div className="my-4 flex flex-wrap gap-2">
        <Bone className="h-10 min-w-56 flex-1" />
        <Bone className="h-10 w-44 max-md:flex-1" />
        <Bone className="h-10 w-44 max-md:flex-1" />
      </div>
      <Bone className="my-2.5 h-4 w-20" />
      <RowsSkeleton rows={8} />
    </>
  );
}

function StockDetailsSkeleton({ buttons }: { buttons: number }) {
  return (
    <>
      <Bone className="mb-3 h-5 w-24" />
      <HeaderSkeleton buttons={buttons * 2} />
      <div className="mt-6 flex items-center gap-4">
        <Bone className="size-16 rounded-xl" />
        <Bone className="h-6 w-20 rounded-full" />
      </div>
      <TilesSkeleton count={6} className="mt-5 grid-cols-6 max-lg:grid-cols-3" />
      <div className="mt-8 grid grid-cols-2 gap-x-12 gap-y-8 max-lg:grid-cols-1">
        {times(2).map((i) => (
          <div key={i}>
            <Bone className="mb-2 h-5 w-24" />
            <RowsSkeleton rows={3} />
          </div>
        ))}
      </div>
    </>
  );
}

function SupplierDetailsSkeleton({ buttons }: { buttons: number }) {
  return (
    <>
      <Bone className="mb-3 h-5 w-28" />
      <HeaderSkeleton buttons={buttons * 2} />
      <div className="mt-6 grid grid-cols-3 gap-x-6 max-md:grid-cols-2">
        {times(6).map((i) => (
          <div key={i} className="border-t border-line py-3">
            <Bone className="h-4 w-20" />
            <Bone className="mt-1.5 h-4 w-28 max-w-full" />
          </div>
        ))}
      </div>
      <Bone className="mt-8 mb-4 h-5 w-36" />
      <RowsSkeleton rows={4} />
    </>
  );
}

function SectionSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <Bone className="mt-6 min-h-64 flex-1 rounded-2xl" />
    </>
  );
}
