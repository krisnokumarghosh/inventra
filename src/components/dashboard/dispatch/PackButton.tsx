"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@heroui/react";
import { PackageOpen } from "lucide-react";
import Field, { messageId } from "@/components/ui/Field";
import { packOrder } from "@/lib/actions/dispatch";
import { formatDay } from "@/lib/date";
import { lineKey, packErrors, type ReadyOrder } from "@/lib/dispatch";
import { firstInvalid } from "@/lib/focus";
import { quantityTypingError, unitOf } from "@/lib/product";
import { salesCode } from "@/lib/sales-order";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** Opens the pick list of one order. `base` is where the new dispatch is shown. */
export default function PackButton({ order, base, dateFormat }: { order: ReadyOrder; base: string; dateFormat: string }) {
  const [open, setOpen] = useState(false);
  const code = salesCode(order.number);

  return (
    <>
      <Button onPress={() => setOpen(true)} aria-label={`Pick and pack ${code}`} className={compactButtonClass.outline}>
        <PackageOpen aria-hidden="true" className="size-4" /> Pick and pack
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
        <Modal.Container placement="center" scroll="inside">
<<<<<<< HEAD
          <Modal.Dialog className="w-full max-w-xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
            <PackForm order={order} base={base} onClose={() => setOpen(false)} />
=======
          <Modal.Dialog className="w-full max-w-xl rounded-2xl! bg-paper p-0 font-medium text-ink">
            <PackForm order={order} base={base} dateFormat={dateFormat} onClose={() => setOpen(false)} />
>>>>>>> 066db9506cab37e3f38c2265815f49c32f0e95d4
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}

function PackForm({ order, base, dateFormat, onClose }: { order: ReadyOrder; base: string; dateFormat: string; onClose: () => void }) {
  // Everything held goes in, unless the quantity is changed. Expired batches stay out.
  const [lines, setLines] = useState(() => order.lines.map(({ itemId, stockId, quantity, expired }) => ({ itemId, stockId, quantity: expired ? "" : quantity })));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  function change(key: string, value: string) {
    const problem = quantityTypingError(value);
    if (!problem) setLines(lines.map((line) => (lineKey(line) === key ? { ...line, quantity: value } : line)));
    setErrors({ ...errors, [key]: problem ?? "" });
    setFormError("");
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = packErrors(lines, order.lines);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      requestAnimationFrame(() => firstInvalid(formRef.current)?.focus());
      return;
    }
    if (lines.every(({ quantity }) => !quantity)) return setFormError("Enter what goes into the parcel.");

    setPending(true);
    try {
      const result = await packOrder({ orderId: order.id, note, lines });
      if (result.success) {
        successToast("The order was packed.");
        router.push(`${base}/${result.id}`);
        return;
      }
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">Pick {salesCode(order.number)}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">
          From {order.warehouse}. Leave a line empty to send it later. Stock leaves only when you send the parcel.
        </p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 text-sm max-md:px-4">
        <ul className="divide-y divide-line border-y border-line">
          {order.lines.map((item) => {
            const key = lineKey(item);
            const unit = unitOf(item.unit).note;
            const errorId = messageId(`pack-${key}`);
            return (
              <li key={key} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-40 flex-1">
                    <p className="font-bold wrap-anywhere">{item.product}</p>
                    <p className="wrap-anywhere text-muted">
                      {item.sku}
                      {item.batchNumber && ` · batch ${item.batchNumber}`}
                    </p>
                    {item.expiryDate && (
                      <p className={item.expired ? "font-bold text-danger" : "text-muted"}>
                        {item.expired ? "Expired" : "Expires"} {formatDay(item.expiryDate, dateFormat)}
                      </p>
                    )}
                  </div>
                  <p className="text-muted">
                    {formatQuantity(item.quantity)} {unit} held
                  </p>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    disabled={item.expired}
                    value={lines.find((line) => lineKey(line) === key)?.quantity ?? ""}
                    onChange={(event) => change(key, event.target.value)}
                    aria-label={`Quantity of ${item.product} to pack`}
                    aria-invalid={Boolean(errors[key])}
                    aria-describedby={errorId}
                    className={`${compactControlClass} w-24 disabled:opacity-50`}
                  />
                </div>
                <p id={errorId} className="text-danger not-empty:mt-2">
                  {errors[key]}
                </p>
              </li>
            );
          })}
        </ul>

        <Field compact name="packNote" label="Note (optional)">
          <input
            id="packNote"
            type="text"
            maxLength={500}
            autoComplete="off"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Courier or tracking number"
            className={compactControlClass}
          />
        </Field>
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        {formError && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : "Mark as packed"}
          </Button>
        </div>
      </div>
    </form>
  );
}
