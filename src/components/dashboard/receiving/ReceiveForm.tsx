"use client";

import { useRef, useState } from "react";
import { Button } from "@heroui/react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { receiveDelivery } from "@/lib/actions/receiving";
import { firstInvalid } from "@/lib/focus";
import { quantityTypingError, unitOf } from "@/lib/product";
import { inBaseUnits, receiveErrors, type ReceiveErrors, type ReceiveLineInput, type ReceivingDetails } from "@/lib/receiving";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** One delivery: what arrived, where it goes, then a second look because stock history cannot be erased. */
export default function ReceiveForm({ orderId, lines, warehouses, today }: { orderId: string } & Pick<ReceivingDetails, "lines" | "warehouses" | "today">) {
  const open = lines.filter(({ remaining }) => Number(remaining) > 0);
  const [requestId] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
  const [warehouseId, setWarehouseId] = useState(warehouses.length === 1 ? warehouses[0].id : "");
  const [note, setNote] = useState("");
  const [values, setValues] = useState<ReceiveLineInput[]>(open.map(({ productId }) => ({ productId, unitId: "", quantity: "", damaged: "", batchNumber: "", expiryDate: "", serials: "" })));
  const [errors, setErrors] = useState<ReceiveErrors>({});
  const [formError, setFormError] = useState("");
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function change(productId: string, field: keyof ReceiveLineInput, value: string) {
    const problem = field === "quantity" || field === "damaged" ? quantityTypingError(value) : undefined;
    if (!problem) setValues(values.map((line) => (line.productId === productId ? { ...line, [field]: value } : line)));
    setErrors({ ...errors, lines: undefined, line: { ...errors.line, [productId]: { ...errors.line?.[productId], [field]: problem } } });
  }

  function showErrors(found: ReceiveErrors) {
    setChecking(false);
    setErrors(found);
    requestAnimationFrame(() => firstInvalid(formRef.current, "#warehouseId")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input = { requestId, warehouseId, note, lines: values };
    const found = receiveErrors(input, lines, today);
    if (Object.keys(found).length > 0) return showErrors(found);
    if (!checking) return setChecking(true);

    setPending(true);
    try {
      const result = await receiveDelivery(orderId, input);
      if (result.success) {
        successToast("The delivery was added to stock.");
        // The page reloads its data, and the form starts again for what is still to come.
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
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-6 text-sm">
      <h2 className="font-bold">What arrived</h2>
      <p className="mt-0.5 text-muted">Leave a product empty when none of it came. You can receive the rest later.</p>

      <fieldset disabled={checking || pending} className="mt-3 space-y-4 disabled:opacity-70">
        <div className="max-w-sm">
          <Field compact name="warehouseId" label="Warehouse" error={errors.warehouseId}>
            {warehouses.length === 0 ? (
              <p id="warehouseId" className="text-danger">
                There is no active warehouse. Add one first.
              </p>
            ) : (
              <Dropdown
                compact
                name="warehouseId"
                label="Warehouse"
                value={warehouseId}
                placeholder="Where it goes"
                options={warehouses.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(id) => {
                  setWarehouseId(id);
                  setErrors({ ...errors, warehouseId: undefined });
                }}
                invalid={Boolean(errors.warehouseId)}
              />
            )}
          </Field>
        </div>

        <ul className="divide-y divide-line border-y border-line">
          {open.map((product) => {
            const line = values.find(({ productId }) => productId === product.productId);
            if (!line) return null;
            const problems = errors.line?.[product.productId] ?? {};
            const errorId = messageId(`line-${product.productId}`);
            const unit = unitOf(product.unit).note;
            const pack = product.units.find(({ id }) => id === line.unitId);
            const total = pack && (line.quantity || line.damaged) && inBaseUnits(String(Number(line.quantity || 0) + Number(line.damaged || 0)), pack.factor);
            const input = (field: keyof ReceiveLineInput, label: string, type = "text", width = "w-28") => (
              <label className={`block text-xs text-muted ${width}`}>
                {label}
                <input
                  type={type}
                  inputMode={field === "quantity" || field === "damaged" ? "decimal" : undefined}
                  min={type === "date" ? today : undefined}
                  autoComplete="off"
                  value={line[field]}
                  onChange={(event) => change(product.productId, field, event.target.value)}
                  aria-label={`${label} of ${product.name}`}
                  aria-invalid={Boolean(problems[field])}
                  aria-describedby={errorId}
                  className={`${compactControlClass} mt-1`}
                />
              </label>
            );

            return (
              <li key={product.productId} className="py-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-40 flex-1 self-center">
                    <p className="font-bold wrap-anywhere">{product.name}</p>
                    <p className="text-muted">
                      {formatQuantity(product.remaining)} {unit} still to come
                    </p>
                    {total && (
                      <p className="font-bold">
                        = {formatQuantity(total)} {unit}
                      </p>
                    )}
                  </div>
                  {product.units.length > 0 && (
                    <label className="block w-40 text-xs text-muted">
                      Counted in
                      <select value={line.unitId} onChange={(event) => change(product.productId, "unitId", event.target.value)} aria-label={`Unit of ${product.name}`} className={`${compactControlClass} mt-1`}>
                        <option value="">{unitOf(product.unit).label}</option>
                        {product.units.map(({ id, name, factor }) => (
                          <option key={id} value={id}>
                            {name} ({formatQuantity(factor)} {unit})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {input("quantity", "Good")}
                  {input("damaged", "Damaged")}
                  {product.tracksExpiry && input("batchNumber", "Batch", "text", "w-32")}
                  {product.tracksExpiry && input("expiryDate", "Expiry date", "date", "w-40")}
                </div>
                {product.tracksSerial && (
                  <label className="mt-2 block text-xs text-muted">
                    Serial numbers of the good units, one per line or separated by commas (scan or type)
                    <textarea
                      rows={3}
                      value={line.serials}
                      onChange={(event) => change(product.productId, "serials", event.target.value)}
                      aria-label={`Serial numbers of ${product.name}`}
                      aria-invalid={Boolean(problems.serials)}
                      aria-describedby={errorId}
                      className={`${compactControlClass} mt-1 h-auto py-2`}
                    />
                  </label>
                )}
                <p id={errorId} className="text-danger not-empty:mt-2">
                  {Object.values(problems).filter(Boolean).join(" ")}
                </p>
              </li>
            );
          })}
        </ul>

        <Field compact name="note" label="Note (optional)" error={errors.note}>
          <textarea
            id="note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={messageId("note")}
            placeholder="Such as the supplier's delivery note number"
            className={`${compactControlClass} h-auto py-2`}
          />
        </Field>
      </fieldset>

      <p role="alert" className="text-danger not-empty:mt-3">
        {errors.lines ?? formError}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {checking && <p className="mr-auto font-bold">Is this right? It goes into the stock history, which cannot be erased.</p>}
        {checking && (
          <Button type="button" isDisabled={pending} onPress={() => setChecking(false)} className={compactButtonClass.plain}>
            Change
          </Button>
        )}
        <Button type="submit" isPending={pending} isDisabled={warehouses.length === 0} className={compactButtonClass.main}>
          {pending ? "Saving…" : checking ? "Yes, add to stock" : "Receive"}
        </Button>
      </div>
    </form>
  );
}
