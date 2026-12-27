"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Spinner } from "@heroui/react";
import { Trash2 } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadTransferOptions, requestTransfer } from "@/lib/actions/transfer";
import { firstInvalid } from "@/lib/focus";
import { quantityTypingError, unitOf } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";
import { transferErrors, type TransferErrors, type TransferInput, type TransferOptions } from "@/lib/transfer";

/** `base` is where to go after creating, such as "/dashboard/owner/transfers". */
type FormProps = { base: string; onClose: () => void };

export default function TransferFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-2xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <Loader {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Fetches the choices each time the form opens, so the amounts are current. */
function Loader(props: FormProps) {
  const [options, setOptions] = useState<TransferOptions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadTransferOptions().then(
      (found) => !closed && setOptions(found),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  if (options && options.warehouses.length >= 2 && options.stock.length > 0) return <Fields {...props} {...options} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">New transfer</Modal.Heading>
      {options ? (
        <p className="mt-2 text-sm text-muted">
          {options.warehouses.length < 2 ? "A transfer needs two warehouses. Add another on the Warehouses page." : "No warehouse has stock to send yet."}
        </p>
      ) : failed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Could not load your stock. Check your connection and try again.
        </p>
      ) : (
        <div className="grid place-items-center py-8">
          <Spinner color="current" aria-label="Loading stock" />
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button onPress={props.onClose} className={compactButtonClass.plain}>
          Close
        </Button>
        {failed && (
          <Button
            onPress={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
            className={compactButtonClass.main}
          >
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

function Fields({ warehouses, stock, base, onClose }: FormProps & TransferOptions) {
  const [input, setInput] = useState<TransferInput>({ fromId: "", toId: "", note: "", lines: [] });
  const [errors, setErrors] = useState<TransferErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const { fromId, toId, note, lines } = input;
  const here = stock.filter((row) => row.warehouseId === fromId);
  const remaining = here.filter(({ id }) => !lines.some((line) => line.stockId === id));
  const choices = warehouses.map(({ id, name }) => ({ value: id, label: name }));
  const title = (row: TransferOptions["stock"][number]) => `${row.name}${row.batchNumber && ` · ${row.batchNumber}`}`;

  function showErrors(found: TransferErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#fromId")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = transferErrors(input, stock);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await requestTransfer(input);
      if (result.success) {
        successToast("The transfer was requested.");
        onClose();
        router.push(`${base}/${result.id}`);
        return;
      }
      if (result.errors) showErrors(result.errors);
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">New transfer</Modal.Heading>
        <p className="mt-1 text-sm text-muted">Nothing moves until it is approved and sent.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field compact name="fromId" label="From" error={errors.fromId}>
            <Dropdown
              compact
              name="fromId"
              label="From"
              value={fromId}
              placeholder="Sending warehouse"
              options={choices}
              onChange={(id) => {
                // The products belong to the warehouse they were picked in.
                setInput({ ...input, fromId: id, lines: [] });
                setErrors({});
              }}
              invalid={Boolean(errors.fromId)}
            />
          </Field>
          <Field compact name="toId" label="To" error={errors.toId}>
            <Dropdown
              compact
              name="toId"
              label="To"
              value={toId}
              placeholder="Receiving warehouse"
              options={choices.filter(({ value }) => value !== fromId)}
              onChange={(id) => {
                setInput({ ...input, toId: id });
                setErrors({ ...errors, toId: undefined });
              }}
              invalid={Boolean(errors.toId)}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-bold">Products</legend>
          {lines.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const row = here.find(({ id }) => id === line.stockId);
                if (!row) return null;
                const unit = unitOf(row.unit).note;
                const errorId = messageId(`line-${row.id}`);
                return (
                  <li key={row.id} className="py-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="min-w-40 flex-1 self-center text-sm">
                        <p className="font-bold wrap-anywhere">{title(row)}</p>
                        <p className="text-muted">
                          {formatQuantity(row.available)} {unit} available
                        </p>
                      </div>
                      <label className="block w-32 text-xs text-muted">
                        Quantity ({unit})
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={line.quantity}
                          onChange={(event) => {
                            const quantity = event.target.value;
                            const problem = quantityTypingError(quantity);
                            if (!problem) setInput({ ...input, lines: lines.map((other) => (other.stockId === row.id ? { ...other, quantity } : other)) });
                            setErrors({ ...errors, line: { ...errors.line, [row.id]: problem ?? "" } });
                          }}
                          aria-label={`Quantity of ${title(row)}`}
                          aria-invalid={Boolean(errors.line?.[row.id])}
                          aria-describedby={errorId}
                          className={`${compactControlClass} mt-1`}
                        />
                      </label>
                      <Button
                        isIconOnly
                        aria-label={`Remove ${title(row)}`}
                        onPress={() => setInput({ ...input, lines: lines.filter(({ stockId }) => stockId !== row.id) })}
                        className="size-10 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:bg-mist hover:text-ink data-[hovered=true]:bg-mist"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                    <p id={errorId} className="text-sm text-danger not-empty:mt-2">
                      {errors.line?.[row.id]}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          {!fromId ? (
            <p className="mt-2 text-sm text-muted">Choose the sending warehouse to see its stock.</p>
          ) : here.length === 0 ? (
            <p className="mt-2 text-sm text-muted">This warehouse has nothing available to send.</p>
          ) : (
            remaining.length > 0 && (
              <div className="mt-3">
                <Dropdown
                  compact
                  name="addProduct"
                  label="Add a product"
                  value=""
                  placeholder="Add a product"
                  searchPlaceholder="Search products"
                  options={remaining.map((row) => ({ value: row.id, label: title(row), note: row.sku }))}
                  onChange={(id) => {
                    setInput({ ...input, lines: [...lines, { stockId: id, quantity: "" }] });
                    setErrors({ ...errors, lines: undefined });
                  }}
                />
              </div>
            )
          )}
          <p role="alert" className="text-sm text-danger not-empty:mt-2">
            {errors.lines}
          </p>
        </fieldset>

        <Field compact name="note" label="Note (optional)" error={errors.note}>
          <textarea
            id="note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(event) => setInput({ ...input, note: event.target.value })}
            aria-describedby={messageId("note")}
            placeholder="Why it is needed"
            className={`${compactControlClass} h-auto py-2`}
          />
        </Field>
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        {formError && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : "Request transfer"}
          </Button>
        </div>
      </div>
    </form>
  );
}
