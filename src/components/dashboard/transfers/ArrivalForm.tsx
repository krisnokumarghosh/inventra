"use client";

import { useRef, useState } from "react";
import { Button } from "@heroui/react";
import SerialPicker from "@/components/dashboard/serials/SerialPicker";
import { changeTransfer } from "@/lib/actions/transfer";
import { quantityTypingError, unitOf } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";
import { arrivalErrors, serialsArriving, type TransferDetails, type TransferItem } from "@/lib/transfer";

/** What arrived at the receiving warehouse, then a second look because stock history cannot be erased. */
export default function ArrivalForm({ id, to, items, serials }: { id: string; to: string; items: TransferItem[]; serials: TransferDetails["serials"] }) {
  const open = items.filter(({ remaining }) => Number(remaining) > 0);
  const [lines, setLines] = useState(open.map((item) => ({ itemId: item.id, quantity: "", damaged: "", expected: item.remaining })));
  const [serialIds, setSerialIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const wanted = serialsArriving(lines, items, serials);

  function change(itemId: string, field: "quantity" | "damaged", value: string) {
    const problem = quantityTypingError(value);
    if (!problem) setLines(lines.map((line) => (line.itemId === itemId ? { ...line, [field]: value } : line)));
    setErrors({ ...errors, [itemId]: problem ?? "" });
    setFormError("");
  }

  function showErrors(found: Record<string, string>) {
    setChecking(false);
    setErrors(found);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = arrivalErrors(lines, items);
    if (Object.keys(found).length > 0) return showErrors(found);
    if (lines.every(({ quantity, damaged }) => !Number(quantity) && !Number(damaged))) return setFormError("Enter what arrived for at least one product.");
    const chosen = serialIds.filter((value) => wanted.some(({ options }) => options.some((option) => option.id === value)));
    const short = wanted.find(({ options, needed }) => options.filter((option) => chosen.includes(option.id)).length !== needed);
    if (short) return setFormError(`Choose ${short.needed} serial ${short.needed === 1 ? "number" : "numbers"} for ${short.product}.`);
    if (!checking) return setChecking(true);

    setPending(true);
    try {
      const result = await changeTransfer(id, { action: "receive", lines, serialIds: chosen });
      if (result.success) {
        successToast("The stock was added.");
        // The page reloads its data, and this form starts again for what is still on the way.
        return;
      }
      if (result.errors) showErrors(result.errors);
      setChecking(false);
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-6 text-sm">
      <h2 className="font-bold">What arrived at {to}</h2>
      <p className="mt-0.5 text-muted">Leave a product empty when none of it came. You can receive the rest later.</p>

      <fieldset disabled={checking || pending} className="mt-3 disabled:opacity-70">
        <ul className="divide-y divide-line border-y border-line">
          {open.map((item) => {
            const line = lines.find(({ itemId }) => itemId === item.id);
            if (!line) return null;
            const unit = unitOf(item.unit).note;
            const errorId = `arrival-${item.id}-message`;
            const input = (field: "quantity" | "damaged", label: string) => (
              <label className="block w-28 text-xs text-muted">
                {label}
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={line[field]}
                  onChange={(event) => change(item.id, field, event.target.value)}
                  aria-label={`${label} of ${item.name}`}
                  aria-invalid={Boolean(errors[item.id])}
                  aria-describedby={errorId}
                  className={`${compactControlClass} mt-1`}
                />
              </label>
            );

            return (
              <li key={item.id} className="py-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-40 flex-1 self-center">
                    <p className="font-bold wrap-anywhere">
                      {item.name}
                      {item.batchNumber && ` · ${item.batchNumber}`}
                    </p>
                    <p className="text-muted">
                      {formatQuantity(item.remaining)} {unit} on the way
                    </p>
                  </div>
                  {input("quantity", "Good")}
                  {input("damaged", "Damaged")}
                </div>
                <p id={errorId} className="text-danger not-empty:mt-2">
                  {errors[item.id]}
                </p>
              </li>
            );
          })}
        </ul>
        {wanted.map((entry) => (
          <div key={entry.productId} className="mt-4">
            <SerialPicker
              title={`Serial numbers of ${entry.product}`}
              note=". Tick the ones that arrived."
              options={entry.options}
              chosen={serialIds}
              max={entry.needed}
              onChange={(ids) => {
                setSerialIds(ids);
                setFormError("");
              }}
            />
          </div>
        ))}
      </fieldset>

      <p role="alert" className="text-danger not-empty:mt-3">
        {formError}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {checking && <p className="mr-auto font-bold">Is this right? It goes into the stock history, which cannot be erased.</p>}
        {checking && (
          <Button type="button" isDisabled={pending} onPress={() => setChecking(false)} className={compactButtonClass.plain}>
            Change
          </Button>
        )}
        <Button type="submit" isPending={pending} className={compactButtonClass.main}>
          {pending ? "Saving…" : checking ? "Yes, add to stock" : "Receive"}
        </Button>
      </div>
    </form>
  );
}
