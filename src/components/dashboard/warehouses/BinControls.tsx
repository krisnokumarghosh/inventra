"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus, Trash2 } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { addBin, assignBin, removeBin } from "@/lib/actions/bin";
import { binCodeError, type Bin } from "@/lib/bin";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

const OFFLINE = "Could not reach the server. Check your connection and try again.";

/** The warehouse's bins, with a form to add one. */
export function BinList({ warehouseId, bins, canEdit }: { warehouseId: string; bins: Bin[]; canEdit: boolean }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [removing, setRemoving] = useState<Bin | null>(null);

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const problem = binCodeError(code);
    if (problem) return setError(problem);
    setPending(true);
    try {
      const result = await addBin(warehouseId, code);
      if (result.success) {
        successToast(`Bin ${code.trim().toUpperCase()} was added.`);
        setCode("");
      } else setError(result.message);
    } catch {
      setError(OFFLINE);
    }
    setPending(false);
  }

  return (
    <section aria-labelledby="bins-title" className="mt-6">
      <h2 id="bins-title" className="font-bold">
        Bins
      </h2>
      {bins.length === 0 ? (
        <p className="mt-1 text-sm text-muted">No bins yet.{canEdit && " Add a shelf or place, then choose it for the stock below."}</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {bins.map((bin) => (
            <li key={bin.id} className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3">
              <strong>{bin.code}</strong>
              <span className="text-muted">
                {bin.lines} {bin.lines === 1 ? "line" : "lines"}
              </span>
              {canEdit && (
                <Button isIconOnly aria-label={`Remove bin ${bin.code}`} onPress={() => setRemoving(bin)} className="size-8 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:text-danger">
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <form noValidate onSubmit={handleSubmit} className="mt-3 flex max-w-sm items-start gap-2">
          <div className="flex-1">
            <Field compact name="code" label="New bin" error={error}>
              <input
                id="code"
                name="code"
                value={code}
                maxLength={20}
                autoComplete="off"
                placeholder="e.g. A-01"
                onChange={(event) => {
                  setCode(event.target.value);
                  setError("");
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={messageId("code")}
                className={compactControlClass}
              />
            </Field>
          </div>
          <Button type="submit" isPending={pending} className={`${compactButtonClass.main} mt-6.5`}>
            <Plus aria-hidden="true" className="size-4" /> Add
          </Button>
        </form>
      )}

      {removing && (
        <StatusDialog
          isOpen
          onClose={() => setRemoving(null)}
          icon={Trash2}
          label="Remove"
          name={`bin ${removing.code}`}
          text="The stock in it stays in the warehouse, without a bin."
          done={`Bin ${removing.code} was removed.`}
          onConfirm={() => removeBin(removing.id)}
        />
      )}
    </section>
  );
}

/** Where one stock line is kept. Saved as soon as it is chosen. */
export function BinPicker({ stockId, binId, bins, label }: { stockId: string; binId: string | null; bins: Bin[]; label: string }) {
  const [pending, setPending] = useState(false);

  async function choose(value: string) {
    if (pending || value === (binId ?? "none")) return;
    setPending(true);
    try {
      const result = await assignBin(stockId, value === "none" ? "" : value);
      if (result.success) successToast("Saved.");
      else errorToast(result.message);
    } catch {
      errorToast(OFFLINE);
    }
    setPending(false);
  }

  return (
    <div className="w-36" aria-busy={pending}>
      <Dropdown compact name={`bin-${stockId}`} label={label} value={binId ?? "none"} options={[{ value: "none", label: "No bin" }, ...bins.map(({ id, code }) => ({ value: id, label: code }))]} onChange={choose} />
    </div>
  );
}
