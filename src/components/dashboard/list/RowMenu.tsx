"use client";

import { Dropdown } from "@heroui/react";
import { Ellipsis, type LucideIcon } from "lucide-react";

type RowMenuProps = { name: string; items: { id: string; label: string; icon: LucideIcon }[]; onAction: (id: string) => void };

/** The three dots at the end of a row. */
export default function RowMenu({ name, items, onAction }: RowMenuProps) {
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={`Actions for ${name}`}
        className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted transition-colors duration-300 hover:bg-mist hover:text-ink aria-expanded:bg-mist aria-expanded:text-ink"
      >
        <Ellipsis aria-hidden="true" className="size-4.5" />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end" className="min-w-36 rounded-xl border border-line bg-surface-raised shadow-lg">
        <Dropdown.Menu aria-label={`Actions for ${name}`} onAction={(key) => onAction(String(key))} className="p-1.5">
          {items.map(({ id, label, icon: Icon }) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={label}
              className="min-h-9 cursor-pointer gap-2.5 rounded-lg px-3 text-sm font-medium text-ink data-[focused=true]:bg-green-50 data-[hovered=true]:bg-green-50"
            >
              <Icon aria-hidden="true" className="size-4" /> {label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
