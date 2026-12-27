"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, PackageCheck } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import SerialPicker from "@/components/dashboard/serials/SerialPicker";
import Dropdown from "@/components/ui/Dropdown";
import { decideReturn } from "@/lib/actions/return";
import { unitOf } from "@/lib/product";
import { DISPOSITIONS, type ReturnDetails } from "@/lib/return";
import { formatDay } from "@/lib/date";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass } from "@/lib/styles";

/** The inspection: choose where each line goes, then complete the return, or reject it all. */
export default function InspectReturn({ id, code, items, dateFormat }: { id: string; code: string; items: ReturnDetails["items"]; dateFormat: string }) {
  const [lines, setLines] = useState(() => items.map((item) => ({ id: item.id, disposition: "", batch: "", serialIds: [] as string[] })));
  const [open, setOpen] = useState<"complete" | "reject" | null>(null);
  const close = () => setOpen(null);
  const change = (itemId: string, changes: { disposition?: string; batch?: string; serialIds?: string[] }) => setLines(lines.map((line) => (line.id === itemId ? { ...line, ...changes } : line)));
  const ready = lines.every((line) => line.disposition);

  return (
    <section aria-labelledby="inspect-heading" className="mt-6 text-sm">
      <h2 id="inspect-heading" className="font-bold">
        Inspection
      </h2>
      <p className="mt-0.5 text-muted">Check what came back and choose where each line goes. Expired batches cannot be restocked as available.</p>

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {items.map((item) => {
          const line = lines.find((entry) => entry.id === item.id)!;
          const several = item.batches.length > 1;
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-2 py-3">
              <div className="min-w-48 flex-1">
                <p className="font-bold wrap-anywhere">{item.product}</p>
                <p className="wrap-anywhere text-muted">
                  {item.sku} · {formatQuantity(item.quantity)} {unitOf(item.unit).note}
                </p>
                {!several &&
                  item.batches.map((batch) =>
                    batch.expiryDate ? (
                      <p key={batch.batchNumber} className={batch.expired ? "font-bold text-danger" : "text-muted"}>
                        Batch {batch.batchNumber} · {batch.expired ? "expired" : "expires"} {formatDay(batch.expiryDate, dateFormat)}
                      </p>
                    ) : null,
                  )}
              </div>
              {several && (
                <div className="w-64 max-md:w-full">
                  <Dropdown
                    compact
                    name={`batch-${item.id}`}
                    label={`Batch of ${item.product} that came back`}
                    value={line.batch || "auto"}
                    options={[
                      { value: "auto", label: "Batch: first to expire" },
                      ...item.batches.map((batch) => ({
                        value: batch.batchNumber,
                        label: `${batch.batchNumber}${batch.expiryDate ? ` · ${batch.expired ? "expired" : "expires"} ${formatDay(batch.expiryDate, dateFormat)}` : ""}`,
                      })),
                    ]}
                    onChange={(value) => change(item.id, { batch: value === "auto" ? "" : value })}
                  />
                </div>
              )}
              <div className="w-52 max-md:w-full">
                <Dropdown
                  compact
                  name={`disposition-${item.id}`}
                  label={`Where ${item.product} goes`}
                  placeholder="Choose where it goes"
                  value={line.disposition}
                  options={DISPOSITIONS}
                  onChange={(value) => change(item.id, { disposition: value })}
                />
              </div>
              {item.serials.length > 0 && (
                <SerialPicker
                  title={`Serial numbers of ${item.product}`}
                  note=". Optional: tick the ones that came back. Restocked ones can be sold again."
                  options={item.serials}
                  chosen={line.serialIds}
                  max={Math.min(Number(item.quantity), item.serials.length)}
                  onChange={(serialIds) => change(item.id, { serialIds })}
                />
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button onPress={() => setOpen("reject")} className={compactButtonClass.plain}>
          <Ban aria-hidden="true" className="size-4" /> Reject
        </Button>
        <Button isDisabled={!ready} onPress={() => setOpen("complete")} className={compactButtonClass.main}>
          <PackageCheck aria-hidden="true" className="size-4" /> Complete
        </Button>
      </div>

      <StatusDialog
        isOpen={open === "complete"}
        onClose={close}
        icon={PackageCheck}
        label="Complete"
        back="Not yet"
        name={code}
        text="The goods go back into stock where you chose, and the sale is taken out of profit. This cannot be undone."
        done={`${code} was completed.`}
        onConfirm={() => decideReturn(id, { action: "complete", lines })}
      />
      <StatusDialog
        isOpen={open === "reject"}
        onClose={close}
        icon={Ban}
        label="Reject"
        back="Keep it"
        name={code}
        text="Nothing goes into stock and the sale stays as it was. This cannot be undone."
        done={`${code} was rejected.`}
        onConfirm={() => decideReturn(id, { action: "reject" })}
      />
    </section>
  );
}
