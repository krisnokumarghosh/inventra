"use client";

import { Autocomplete, ListBox, SearchField, Select, useFilter } from "@heroui/react";
import { messageId } from "@/components/ui/Field";
import { compactControlClass, controlClass } from "@/lib/styles";

/** `note` is the short code shown on the right, such as BDT or GMT+6. */
export type DropdownOption = { value: string; label: string; note?: string };

type DropdownProps = {
  name: string;
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  invalid?: boolean;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Text inside the search box. Leave it out for short lists that need no search. */
  searchPlaceholder?: string;
  /** Smaller, for the dashboard. */
  compact?: boolean;
};

const noteClass = "shrink-0 rounded-full px-2.5 py-1 text-sm leading-none font-bold";

/** Themed dropdown. Goes inside a Field, which draws the label, hint and error. */
export default function Dropdown({ name, label, value, options, onChange, invalid, placeholder, searchPlaceholder, compact }: DropdownProps) {
  const { contains } = useFilter({ sensitivity: "base" });
  const selected = options.find((option) => option.value === value);

  // A searchable list keeps its height, so the popover does not move while you type.
  const list = (
    <ListBox
      items={options}
      className={`p-2! ${searchPlaceholder ? "h-72" : "max-h-72"}`}
      renderEmptyState={() => <p className="px-3 py-6 text-center text-base text-muted">No match found.</p>}
    >
      {(option) => (
        <ListBox.Item
          id={option.value}
          textValue={`${option.label} ${option.note ?? ""}`}
          className={`group/option justify-between gap-3 px-3! font-medium ${compact ? "min-h-9 rounded-lg py-1.5 text-sm" : "min-h-11 rounded-xl py-2 text-base"} text-ink data-[focused=true]:bg-green-50 data-[hovered=true]:bg-green-50 data-[selected=true]:bg-yellow data-[selected=true]:font-bold data-[selected=true]:text-on-accent`}
        >
          <span className="min-w-0 wrap-break-word">{option.label}</span>
          {option.note && <span className={`${noteClass} bg-green-100 text-green group-data-[selected=true]/option:bg-white group-data-[selected=true]/option:text-on-accent`}>{option.note}</span>}
        </ListBox.Item>
      )}
    </ListBox>
  );

  return (
    <Select
      aria-label={label}
      aria-describedby={messageId(name)}
      value={value || null}
      onChange={(key) => key !== null && onChange(String(key))}
      isInvalid={invalid}
      fullWidth
    >
      <Select.Trigger id={name} className={`${compact ? compactControlClass : controlClass} flex cursor-pointer items-center pr-11! shadow-none data-[pressed=true]:border-green`}>
        <Select.Value className={`flex min-w-0 items-center justify-between gap-3 ${compact ? "text-sm!" : "text-lg!"}`}>
          <span className={`truncate ${selected ? "" : "text-muted"}`}>{selected?.label ?? placeholder}</span>
          {selected?.note && <span className={`${noteClass} text-green ${compact ? "bg-green-50" : "bg-surface"}`}>{selected.note}</span>}
        </Select.Value>
        <Select.Indicator className={`right-4 text-ink ${compact ? "size-4!" : "size-5!"}`} />
      </Select.Trigger>

      {/* data-lenis-prevent lets the mouse wheel scroll the list instead of the page. */}
      <Select.Popover data-lenis-prevent className="w-(--trigger-width) overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-lg">
        {searchPlaceholder ? (
          <Autocomplete.Filter filter={contains}>
            <SearchField autoFocus aria-label={searchPlaceholder} className="border-b border-line p-2">
              <SearchField.Group className="h-11 rounded-xl border border-line bg-green-50 shadow-none">
                <SearchField.SearchIcon className="text-ink" />
                <SearchField.Input placeholder={searchPlaceholder} className="text-base font-medium text-ink placeholder:text-muted" />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            {list}
          </Autocomplete.Filter>
        ) : (
          list
        )}
      </Select.Popover>
    </Select>
  );
}
