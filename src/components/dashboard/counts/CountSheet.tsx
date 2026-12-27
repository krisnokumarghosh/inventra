"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Check, ChevronLeft, ChevronRight, ListChecks, Send, X } from "lucide-react";
import { CELL, EmptyList } from "@/components/dashboard/list/ListPieces";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import Dropdown from "@/components/ui/Dropdown";
import { changeCount } from "@/lib/actions/count";
import type { CountDetails, CountEntry, CountLine } from "@/lib/count";
import { PAGE_SIZE } from "@/lib/list";
import { quantityTypingError, unitOf } from "@/lib/product";
import { formatChange, formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

const SHOW = [
  { value: "all", label: "All lines" },
  { value: "uncounted", label: "Not counted" },
  { value: "different", label: "With a difference" },
];

const CONFIRMS = {
  submit: { icon: Send, label: "Send in", text: "The numbers can no longer be changed. Lines left empty will not be touched.", done: "Sent in for approval." },
  approve: { icon: Check, label: "Approve", text: "Each difference is added to today’s stock and goes into the history, which cannot be erased.", done: "The differences were applied." },
  cancel: { icon: X, label: "Cancel", text: "The stock stays as it is and the numbers are not used.", done: "The count was cancelled." },
};

/** Differences are rounded to 3 decimals, the most a quantity can have. */
const difference = (line: CountLine, value: string) => (value.trim() && !Number.isNaN(Number(value)) ? Math.round((Number(value) - Number(line.expected)) * 1000) / 1000 : null);

export default function CountSheet({ count, canCount, canApprove }: { count: CountDetails; canCount: boolean; canApprove: boolean }) {
  const [values, setValues] = useState(() => Object.fromEntries(count.lines.map(({ id, counted }) => [id, counted ?? ""])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("all");
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState<keyof typeof CONFIRMS | null>(null);
  const [saving, setSaving] = useState(false);

  const editing = count.status === "OPEN" && canCount;
  const running = count.status === "OPEN" || count.status === "SUBMITTED";
  const changed: CountEntry[] = count.lines.filter(({ id, counted }) => (values[id].trim() ? Number(values[id]) : null) !== (counted === null ? null : Number(counted))).map(({ id }) => ({ id, counted: values[id] }));
  const words = search.trim().toLowerCase();
  const found = count.lines.filter((line) => {
    const { product, batchNumber, bin, id } = line;
    if (words && !`${product.name} ${product.sku} ${batchNumber} ${bin ?? ""}`.toLowerCase().includes(words)) return false;
    // Filtered on what was saved, so a line does not vanish while its number is typed.
    if (show === "uncounted") return line.counted === null;
    if (show === "different") return Boolean(difference(line, count.status === "OPEN" ? (line.counted ?? "") : values[id]));
    return true;
  });
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const shownPage = Math.min(page, pages);
  const lines = found.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE);
  const counted = Object.values(values).filter((value) => value.trim()).length;

  async function save() {
    setSaving(true);
    try {
      const result = await changeCount(count.id, "save", changed);
      if (result.success) successToast("Saved.");
      else {
        setErrors(result.errors ?? {});
        errorToast(result.message);
      }
    } catch {
      errorToast("Could not reach the server. Check your connection and try again.");
    }
    setSaving(false);
  }

  async function act(action: keyof typeof CONFIRMS) {
    const result = await changeCount(count.id, action, action === "submit" ? changed : []);
    if (!result.success && result.errors) setErrors(result.errors);
    return result;
  }

  return (
    <section aria-label="Count lines" className="mt-6 flex flex-1 flex-col">
      {running && (
        <p className="mb-3 text-sm text-muted">
          Count only units that can be sold. Leave out units held for orders, damaged or quarantined. Only the difference from the noted number is applied, so
          deliveries and sales recorded since are kept. Empty lines are not changed.
        </p>
      )}

      <div role="search" className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search lines"
          placeholder="Search name, SKU, batch or bin"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className={`${compactControlClass} min-w-56 flex-1`}
        />
        <div className="w-48 max-md:flex-1">
          <Dropdown
            compact
            name="show"
            label="Which lines"
            value={show}
            options={SHOW}
            onChange={(value) => {
              setShow(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {lines.length === 0 ? (
        <EmptyList icon={ListChecks} title="Nothing matches" text="Try another word, or show all lines." />
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className={`${CELL} font-semibold`}>
                Product
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Noted
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold`}>
                Counted
              </th>
              <th scope="col" className={`${CELL} text-right font-semibold max-sm:hidden`}>
                Difference
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {lines.map((line) => {
              const { id, product, batchNumber, bin, expected, reserved } = line;
              const change = difference(line, values[id]);
              const changeText = change === null ? "—" : change === 0 ? "0" : formatChange(String(change));
              return (
                <tr key={id}>
                  <td className={CELL}>
                    <p className="font-bold wrap-anywhere">{product.name}</p>
                    <p className="wrap-anywhere text-muted">
                      {product.sku}
                      {batchNumber && ` · Batch ${batchNumber}`}
                      {bin && ` · Bin ${bin}`}
                      {running && Number(reserved) > 0 && ` · ${formatQuantity(reserved)} held for orders`}
                    </p>
                  </td>
                  <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
                    {formatQuantity(expected)} <span className="text-muted">{unitOf(product.unit).note}</span>
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>
                    {editing ? (
                      <>
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          aria-label={`Counted ${product.name}${batchNumber && ` batch ${batchNumber}`}`}
                          aria-invalid={Boolean(errors[id])}
                          aria-describedby={errors[id] ? `error-${id}` : undefined}
                          value={values[id]}
                          onChange={(event) => {
                            const problem = quantityTypingError(event.target.value);
                            setErrors((previous) => ({ ...previous, [id]: problem || "" }));
                            if (!problem) setValues((previous) => ({ ...previous, [id]: event.target.value }));
                          }}
                          className={`${compactControlClass} ml-auto w-24! text-right`}
                        />
                        {errors[id] && (
                          <p id={`error-${id}`} className="mt-1 text-danger">
                            {errors[id]}
                          </p>
                        )}
                      </>
                    ) : values[id] ? (
                      formatQuantity(values[id])
                    ) : (
                      <span className="text-muted">Not counted</span>
                    )}
                    <p className="text-muted sm:hidden">{changeText}</p>
                  </td>
                  <td className={`${CELL} text-right font-bold tabular-nums max-sm:hidden`}>{changeText}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <p className="text-muted">
          {counted} of {count.lines.length} counted
          {changed.length > 0 && " · not saved yet"}
        </p>
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center gap-2">
            <Button isDisabled={shownPage === 1} onPress={() => setPage(shownPage - 1)} className={compactButtonClass.outline}>
              <ChevronLeft aria-hidden="true" className="size-4" /> Back
            </Button>
            <span>
              Page {shownPage} of {pages}
            </span>
            <Button isDisabled={shownPage === pages} onPress={() => setPage(shownPage + 1)} className={compactButtonClass.outline}>
              Next <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </nav>
        )}
        <div className="flex flex-wrap gap-2">
          {running && canCount && (
            <Button isDisabled={saving} onPress={() => setConfirm("cancel")} className={compactButtonClass.plain}>
              Cancel count
            </Button>
          )}
          {editing && (
            <>
              <Button isPending={saving} isDisabled={changed.length === 0} onPress={save} className={compactButtonClass.outline}>
                {saving ? "Saving…" : "Save"}
              </Button>
              <Button isDisabled={saving || counted === 0} onPress={() => setConfirm("submit")} className={compactButtonClass.main}>
                Send in
              </Button>
            </>
          )}
          {count.status === "SUBMITTED" && canApprove && (
            <Button onPress={() => setConfirm("approve")} className={compactButtonClass.main}>
              Approve
            </Button>
          )}
        </div>
      </div>

      {confirm && (
        <StatusDialog
          isOpen
          onClose={() => setConfirm(null)}
          {...CONFIRMS[confirm]}
          back="Go back"
          name="this count"
          onConfirm={() => act(confirm)}
        />
      )}
    </section>
  );
}
