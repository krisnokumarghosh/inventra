"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button, Modal } from "@heroui/react";
import { useRouter } from "next/navigation";
import SerialPicker from "@/components/dashboard/serials/SerialPicker";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import type { AdjustmentKind, StockCondition } from "@/generated/prisma/enums";
import { adjustStock } from "@/lib/actions/adjustment";
import { CONDITIONS, KINDS, REASON_LABELS, adjustmentErrors, conditionLabel, type AdjustmentErrors, type AdjustmentInput, type StockPlace } from "@/lib/adjustment";
import { quantityTypingError, unitOf } from "@/lib/product";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

type Values = Omit<AdjustmentInput, "expected" | "kind" | "from"> & { kind: AdjustmentKind; from: StockCondition };

/** Top to bottom, so the first problem gets the focus. */
const FIELD_ORDER: (keyof AdjustmentInput)[] = ["kind", "stockId", "from", "to", "quantity", "serialIds", "reason", "note"];

/** Two steps: fill it in, then check it. The history cannot be erased, so nothing is saved before the second step. */
export default function AdjustmentForm({ places, productId: initialProduct = "", onClose }: { places: StockPlace[]; productId?: string; onClose: () => void }) {
  /** With only one place there is nothing to choose. */
  const onlyPlaceOf = (id: string) => {
    const own = places.filter(({ product }) => product.id === id);
    return own.length === 1 ? own[0].id : "";
  };

  const [productId, setProductId] = useState(initialProduct);
  const [values, setValues] = useState<Values>({ stockId: onlyPlaceOf(initialProduct), kind: "COUNT", from: "AVAILABLE", to: "", quantity: "", reason: "", note: "", serialIds: [] });
  const [errors, setErrors] = useState<AdjustmentErrors>({});
  const [formError, setFormError] = useState("");
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const products = [...new Map(places.map(({ product }) => [product.id, product])).values()];
  const place = places.find(({ id }) => id === values.stockId);
  const unit = place && unitOf(place.product.unit).note;
  const { kind, from } = values;
  const current = place?.amounts[from] ?? "0";
  const to = values.to as StockCondition;

  function change(changes: Partial<Values>) {
    // Ticked serial numbers belong to one place and one kind of change.
    setValues((previous) => ({ ...previous, ...(("stockId" in changes || "kind" in changes) && { serialIds: [] }), ...changes }));
    setErrors((previous) => ({ ...previous, ...Object.fromEntries(Object.keys(changes).map((field) => [field, undefined])) }));
    setFormError("");
  }

  function showErrors(found: AdjustmentErrors) {
    // Drawn at once, so the fields are back on screen before one gets the focus.
    flushSync(() => {
      setErrors(found);
      setChecking(false);
    });
    const first = FIELD_ORDER.find((field) => found[field]);
    formRef.current?.querySelector<HTMLElement>(first === "stockId" && !productId ? "#productId" : `#${first}`)?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input: AdjustmentInput = { ...values, expected: current };
    const found = adjustmentErrors(input, place && { unit: place.product.unit, amounts: place.amounts });
    if (Object.keys(found).length > 0) return showErrors(found);
    if (!checking) return setChecking(true);

    setPending(true);
    try {
      const result = await adjustStock(input);
      if (result.success) {
        successToast(result.pending ? "Sent to an owner or admin for approval." : `${place?.product.name} was adjusted.`);
        return onClose();
      }
      if (result.errors) showErrors(result.errors);
      else {
        setFormError(result.message);
        setChecking(false);
        // Brings in the current numbers, which may be why it was refused.
        router.refresh();
      }
    } catch {
      setFormError("Could not reach the server. Check your connection, then look at the stock before you try again.");
    }
    setPending(false);
  }

  const control = (field: "quantity" | "note") => ({
    id: field,
    name: field,
    type: "text",
    value: values[field],
    autoComplete: "off",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const problem = field === "quantity" && quantityTypingError(event.target.value);
      if (problem) setErrors((previous) => ({ ...previous, quantity: problem }));
      else change({ [field]: event.target.value });
    },
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
    className: compactControlClass,
  });

  const placeLabel = (option: StockPlace) => option.warehouse + (option.batchNumber && ` · ${option.batchNumber}`);
  const amountOf = (condition: StockCondition) => `${formatQuantity(place?.amounts[condition] ?? "0")} ${unit}`;
  const after = (condition: StockCondition, difference: number) => `${amountOf(condition)} → ${formatQuantity(String(Number(place?.amounts[condition]) + difference))} ${unit}`;
  const quantity = Number(values.quantity);

  const summary = checking && place && [
    { label: "Product", value: place.product.name },
    { label: "Where", value: placeLabel(place) },
    { label: conditionLabel(from, place.expired), value: after(from, kind === "COUNT" ? quantity - Number(current) : -quantity) },
    ...(kind === "CONDITION" ? [{ label: conditionLabel(to, place.expired), value: after(to, quantity) }] : []),
    ...(values.serialIds?.length ? [{ label: "Serial numbers", value: place.serials.filter(({ id }) => values.serialIds?.includes(id)).map(({ serial }) => serial).join(", ") }] : []),
    { label: "Reason", value: REASON_LABELS[values.reason as keyof typeof REASON_LABELS] },
    ...(values.note.trim() ? [{ label: "Note", value: values.note.trim() }] : []),
  ];

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{checking ? "Is this right?" : "Adjust stock"}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">{checking ? "It goes into the stock history, and history cannot be erased." : "The old number stays in the history."}</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-5 overflow-y-auto px-6 py-5 max-md:px-4">
        {summary ? (
          <dl className="divide-y divide-line border-y border-line text-sm">
            {summary.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-bold wrap-anywhere tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <>
            <Field compact name="kind" label="What do you want to do?" error={errors.kind}>
              <Dropdown
                compact
                name="kind"
                label="What do you want to do?"
                value={kind}
                options={(Object.keys(KINDS) as AdjustmentKind[]).map((value) => ({ value, label: KINDS[value].label }))}
                onChange={(value) => {
                  change({ kind: value as AdjustmentKind, from: "AVAILABLE", to: "", quantity: "", reason: "" });
                  setErrors({});
                }}
                invalid={Boolean(errors.kind)}
              />
            </Field>
            <Field compact name="productId" label="Product" error={productId ? undefined : errors.stockId && "Choose a product."}>
              <Dropdown
                compact
                name="productId"
                label="Product"
                value={productId}
                placeholder="Choose a product"
                searchPlaceholder="Search products"
                options={products.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
                onChange={(value) => {
                  setProductId(value);
                  change({ stockId: onlyPlaceOf(value), from: "AVAILABLE", to: "" });
                }}
                invalid={!productId && Boolean(errors.stockId)}
              />
            </Field>
            {productId && (
              <Field compact name="stockId" label="Where" error={errors.stockId}>
                <Dropdown
                  compact
                  name="stockId"
                  label="Where"
                  value={values.stockId}
                  placeholder="Choose a place"
                  options={places
                    .filter(({ product }) => product.id === productId)
                    .map((option) => ({ value: option.id, label: placeLabel(option), note: option.expired ? "Expired" : undefined }))}
                  onChange={(value) => change({ stockId: value, from: "AVAILABLE", to: "" })}
                  invalid={Boolean(errors.stockId)}
                />
              </Field>
            )}
            {place && (
              <>
                {kind !== "COUNT" && (
                  <div className={kind === "CONDITION" ? "grid grid-cols-2 gap-x-3 gap-y-5 max-sm:grid-cols-1" : ""}>
                    <Field compact name="from" label={kind === "CONDITION" ? "It is now" : "Take it from"} error={errors.from}>
                      <Dropdown
                        compact
                        name="from"
                        label={kind === "CONDITION" ? "It is now" : "Take it from"}
                        value={from}
                        options={CONDITIONS.map((value) => ({ value, label: conditionLabel(value, place.expired) }))}
                        onChange={(value) => change({ from: value as StockCondition, to: "" })}
                        invalid={Boolean(errors.from)}
                      />
                    </Field>
                    {kind === "CONDITION" && (
                      <Field compact name="to" label="Change it to" error={errors.to}>
                        <Dropdown
                          compact
                          name="to"
                          label="Change it to"
                          value={values.to}
                          placeholder="Choose"
                          options={CONDITIONS.filter((value) => value !== from).map((value) => ({ value, label: conditionLabel(value, place.expired) }))}
                          onChange={(value) => change({ to: value })}
                          invalid={Boolean(errors.to)}
                        />
                      </Field>
                    )}
                  </div>
                )}
                <Field
                  compact
                  name="quantity"
                  label={kind === "COUNT" ? `How many did you count? (${unit})` : `How many? (${unit})`}
                  hint={`The system says ${amountOf(from)} ${conditionLabel(from, place.expired).toLowerCase()}.`}
                  error={errors.quantity}
                >
                  <input {...control("quantity")} inputMode="decimal" placeholder="0" />
                </Field>
                {kind === "REMOVAL" && place.serials.length > 0 && (
                  <div id="serialIds" tabIndex={-1} className="text-sm">
                    <SerialPicker
                      title="Serial numbers removed"
                      note=". Optional: they are marked as removed."
                      options={place.serials}
                      chosen={values.serialIds ?? []}
                      max={Math.min(Math.floor(quantity) || 0, place.serials.length)}
                      onChange={(serialIds) => change({ serialIds })}
                    />
                    <p role="alert" className="text-danger not-empty:mt-2">
                      {errors.serialIds}
                    </p>
                  </div>
                )}
              </>
            )}
            <Field compact name="reason" label="Reason" error={errors.reason}>
              <Dropdown
                compact
                name="reason"
                label="Reason"
                value={values.reason}
                placeholder="Choose a reason"
                options={KINDS[kind].reasons.map((value) => ({ value, label: REASON_LABELS[value] }))}
                onChange={(value) => {
                  change({ reason: value });
                  setErrors((previous) => ({ ...previous, note: undefined }));
                }}
                invalid={Boolean(errors.reason)}
              />
            </Field>
            <Field compact name="note" label="Note" error={errors.note}>
              <input {...control("note")} maxLength={200} placeholder={values.reason === "OTHER" ? "What happened?" : "Optional"} />
            </Field>
          </>
        )}
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        {formError && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" isDisabled={pending} onPress={checking ? () => setChecking(false) : onClose} className={compactButtonClass.plain}>
            {checking ? "Go back" : "Cancel"}
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : checking ? "Yes, save it" : "Continue"}
          </Button>
        </div>
      </div>
    </form>
  );
}
