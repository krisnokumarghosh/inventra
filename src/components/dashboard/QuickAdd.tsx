"use client";

import { useRouter } from "next/navigation";
import { Dropdown } from "@heroui/react";
import { CirclePlus } from "lucide-react";
import type { MemberRole } from "@/generated/prisma/enums";
import { dashboardPath, findMenuItem } from "@/lib/dashboard-menu";
import { canEditProducts } from "@/lib/product";
import { canEditPurchaseOrders } from "@/lib/purchase-order";
import { canEditSalesOrders } from "@/lib/sales-order";
import { canMoveStock } from "@/lib/transfer";
import { canChangeStock } from "@/lib/stock";
import { canEditSuppliers } from "@/lib/supplier";

const FORMS = [
  { slug: "products", label: "Product", allowed: canEditProducts },
  { slug: "stock", label: "Opening stock", allowed: canChangeStock },
  { slug: "adjustments", label: "Stock adjustment", allowed: canChangeStock },
  { slug: "suppliers", label: "Supplier", allowed: canEditSuppliers },
  { slug: "purchase-orders", label: "Purchase order", allowed: canEditPurchaseOrders },
  { slug: "transfers", label: "Transfer", allowed: canMoveStock },
  { slug: "sales-orders", label: "Sales order", allowed: canEditSalesOrders },
];

type QuickAddProps = { role: MemberRole; customRole?: { hiddenSections: string[]; readOnly: boolean } | null; onNavigate?: () => void };

/** Opens the "add" form of a page straight away. Roles that can only look do not get the button. */
export default function QuickAdd({ role, customRole, onNavigate }: QuickAddProps) {
  const router = useRouter();
  const forms = FORMS.filter(({ slug, allowed }) => allowed(role) && !customRole?.readOnly && !customRole?.hiddenSections.includes(slug));
  if (forms.length === 0) return null;

  return (
    <Dropdown>
      <Dropdown.Trigger className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg bg-green px-3 text-sm font-bold text-white transition-colors duration-300 hover:bg-green-400 aria-expanded:bg-green-400 max-lg:h-11 max-lg:text-base">
        <CirclePlus aria-hidden="true" className="size-4" /> Quick add
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom start" className="min-w-50 rounded-xl border border-line bg-surface-raised shadow-lg">
        <Dropdown.Menu
          aria-label="Quick add"
          className="p-1.5"
          onAction={(slug) => {
            onNavigate?.();
            router.push(`${dashboardPath(role, String(slug))}?new=1`);
          }}
        >
          {forms.map(({ slug, label }) => {
            const Icon = findMenuItem(slug)?.icon;
            return (
              <Dropdown.Item
                key={slug}
                id={slug}
                textValue={label}
                className="min-h-9 cursor-pointer gap-2.5 rounded-lg px-3 text-sm font-medium text-ink data-[focused=true]:bg-green-50 data-[hovered=true]:bg-green-50"
              >
                {Icon && <Icon aria-hidden="true" className="size-4" />} {label}
              </Dropdown.Item>
            );
          })}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
