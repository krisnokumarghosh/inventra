"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@heroui/react";
import { Plus } from "lucide-react";
import SerialPicker from "@/components/dashboard/serials/SerialPicker";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { createReturn } from "@/lib/actions/return";
import { firstInvalid } from "@/lib/focus";
import { quantityTypingError, unitOf } from "@/lib/product";
import { orderCode } from "@/lib/purchase-order";
import { RETURN_KINDS, returnErrors, serialsNeeded, type ReturnErrors, type ReturnKind, type ReturnableOrder } from "@/lib/return";
import { salesCode } from "@/lib/sales-order";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

const TITLES = { sales: "New customer return", purchase: "Return to supplier" };

type FormProps = { kind: ReturnKind; orders: ReturnableOrder[]; base: string };

export default function NewReturn(props: FormProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> {TITLES[props.kind]}
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen} isDismissable={false} className="bg-ink/60">
        <Modal.Container placement="center" scroll="inside">
          <Modal.Dialog className="w-full max-w-xl rounded-2xl! bg-paper p-0 font-medium text-ink">
            <ReturnForm {...props} onClose={() => setOpen(false)} />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}

function ReturnForm({ kind, orders, base, onClose }: FormProps & { onClose: () => void }) {
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [serialIds, setSerialIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<ReturnErrors>({});
  const [formError, setFormError] = useState("");
  /** A return to a supplier takes stock out at once, so it is asked about first. */
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const order = orders.find(({ id }) => id === orderId);
  const lines = (order?.lines ?? []).map(({ key }) => ({ key, quantity: quantities[key] ?? "" }));
  const serials = serialsNeeded(lines, order);
  const { party, order: orderLabel } = RETURN_KINDS[kind];
  const code = kind === "sales" ? salesCode : orderCode;

  /** Any change takes back the confirmation. */
  const clear = (next: ReturnErrors = {}) => {
    setErrors(next);
    setFormError("");
    setConfirming(false);
  };

  function changeQuantity(key: string, value: string) {
    const problem = quantityTypingError(value);
    if (!problem) setQuantities({ ...quantities, [key]: value });
    clear({ ...errors, lines: undefined, line: { ...errors.line, [key]: problem ?? "" } });
  }

  function showErrors(found: ReturnErrors) {
    setErrors(found);
    setConfirming(false);
    requestAnimationFrame(() => firstInvalid(formRef.current, "input[inputmode='decimal']")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    // Only numbers of the products still being returned are sent.
    const input = { kind, orderId, reason, lines, serialIds: serialIds.filter((id) => serials.some(({ options }) => options.some((option) => option.id === id))) };
    const found = returnErrors(input, order);
    if (Object.keys(found).length > 0) return showErrors(found);
    if (kind === "purchase" && !confirming) return setConfirming(true);

    setPending(true);
    try {
      const result = await createReturn(input);
      if (result.success) {
        successToast(kind === "sales" ? "The return is waiting for inspection." : "The goods were sent back.");
        router.push(`${base}/${result.id}`);
        return;
      }
      if (result.errors) showErrors(result.errors);
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setConfirming(false);
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{TITLES[kind]}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">
          {kind === "sales"
            ? "Up to what was sent, less what is already returned. Stock changes only after the inspection."
            : "Up to what was received and is still free. Stock leaves at once, and you owe the supplier that much less."}
        </p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 text-sm max-md:px-4">
        {orders.length === 0 ? (
          <p>{kind === "sales" ? "Nothing that was sent can be returned." : "Nothing that was received is left to send back."}</p>
        ) : (
          <Field compact name="returnOrder" label={orderLabel} error={errors.orderId}>
            <Dropdown
              compact
              name="returnOrder"
              label={orderLabel}
              placeholder={`Choose by number or ${party.toLowerCase()}`}
              searchPlaceholder="Search orders"
              value={orderId}
              invalid={Boolean(errors.orderId)}
              options={orders.map(({ id, number, party: name }) => ({ value: id, label: `${code(number)} · ${name}` }))}
              onChange={(value) => {
                setOrderId(value);
                setQuantities({});
                setSerialIds([]);
                clear();
              }}
            />
          </Field>
        )}

        {order && (
          <ul className="divide-y divide-line border-y border-line">
            {order.lines.map((line) => {
              const errorId = messageId(`return-${line.key}`);
              const problem = errors.line?.[line.key];
              return (
                <li key={line.key} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-40 flex-1">
                      <p className="font-bold wrap-anywhere">{line.product}</p>
                      <p className="wrap-anywhere text-muted">
                        {line.sku} · {line.note}
                      </p>
                    </div>
                    <p className="text-muted">
                      up to {line.max} {unitOf(line.unit).note}
                    </p>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={quantities[line.key] ?? ""}
                      onChange={(event) => changeQuantity(line.key, event.target.value)}
                      aria-label={`Quantity of ${line.product} to return (${line.note})`}
                      aria-invalid={Boolean(problem)}
                      aria-describedby={errorId}
                      className={`${compactControlClass} w-24`}
                    />
                  </div>
                  <p id={errorId} className="text-danger not-empty:mt-2">
                    {problem}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-danger empty:hidden" role="alert">
          {errors.lines}
        </p>

        {serials.map((entry) => (
          <SerialPicker
            key={entry.key}
            title={`${entry.product} · ${entry.warehouse}`}
            note={entry.needed < entry.quantity && `. The other ${entry.quantity - entry.needed} have no serial number on record.`}
            options={entry.options}
            chosen={serialIds}
            max={entry.needed}
            onChange={(ids) => {
              setSerialIds(ids);
              clear({ ...errors, serials: undefined });
            }}
          />
        ))}
        <p className="text-danger empty:hidden" role="alert">
          {errors.serials}
        </p>

        {orders.length > 0 && (
          <Field compact name="returnReason" label="Reason" error={errors.reason}>
            <input
              id="returnReason"
              type="text"
              maxLength={500}
              autoComplete="off"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                clear({ ...errors, reason: undefined });
              }}
              placeholder="Why is it coming back?"
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={messageId("returnReason")}
              className={compactControlClass}
            />
          </Field>
        )}
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        {formError && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        {confirming && (
          <p role="alert" className="mb-3 rounded-lg bg-mist px-3 py-2 text-sm">
            The stock leaves now. This cannot be undone.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} isDisabled={orders.length === 0} className={compactButtonClass.main}>
            {pending ? "Saving…" : kind === "sales" ? "Request return" : confirming ? "Yes, send back" : "Send back"}
          </Button>
        </div>
      </div>
    </form>
  );
}
