"use client";

import { formatDay } from "@/lib/date";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button, Modal } from "@heroui/react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { addOpeningStock } from "@/lib/actions/stock";
import { quantityTypingError, unitOf } from "@/lib/product";
import { formatQuantity, openingErrors, type OpeningErrors, type OpeningInput, type StockOptions } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** Top to bottom, so the first problem gets the focus. */
const FIELD_ORDER: (keyof OpeningInput)[] = ["productId", "warehouseId", "quantity", "batchNumber", "expiryDate"];

/** Two steps: fill it in, then check it. The stock history cannot be erased, so nothing is saved before the second step. */
export default function OpeningStockForm({ options, dateFormat, productId = "", onClose }: { options: StockOptions; dateFormat: string; productId?: string; onClose: () => void }) {
  const { products, warehouses } = options;
  const [values, setValues] = useState<OpeningInput>({ productId, warehouseId: warehouses.length === 1 ? warehouses[0].id : "", quantity: "", batchNumber: "", expiryDate: "" });
  const [errors, setErrors] = useState<OpeningErrors>({});
  const [formError, setFormError] = useState("");
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const product = products.find(({ id }) => id === values.productId);
  const warehouse = warehouses.find(({ id }) => id === values.warehouseId);
  const unit = product && unitOf(product.unit).note;

  function change(field: keyof OpeningInput, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFormError("");
  }

  function showErrors(found: OpeningErrors) {
    // Drawn at once, so the fields are back on screen before one gets the focus.
    flushSync(() => {
      setErrors(found);
      setChecking(false);
    });
    formRef.current?.querySelector<HTMLElement>(`#${FIELD_ORDER.find((field) => found[field])}`)?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = openingErrors(values, product);
    if (Object.keys(found).length > 0) return showErrors(found);
    if (!checking) return setChecking(true);

    setPending(true);
    try {
      const result = await addOpeningStock(values);
      if (result.success) {
        successToast(`${formatQuantity(values.quantity)} ${unit} of ${product?.name} added.`);
        return onClose();
      }
      if (result.errors) showErrors(result.errors);
      else setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection, then look at the stock before you try again.");
    }
    setPending(false);
  }

  const control = (field: "quantity" | "batchNumber" | "expiryDate") => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const problem = field === "quantity" && quantityTypingError(event.target.value);
      if (problem) setErrors((previous) => ({ ...previous, quantity: problem }));
      else change(field, event.target.value);
    },
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
    className: compactControlClass,
  });

  const summary = [
    { label: "Product", value: product?.name },
    { label: "Warehouse", value: warehouse?.name },
    { label: "Quantity", value: `${formatQuantity(values.quantity || "0")} ${unit}` },
    ...(product?.tracksExpiry && checking
      ? [
          { label: "Batch", value: values.batchNumber.trim().toUpperCase() },
          { label: "Expiry date", value: formatDay(values.expiryDate, dateFormat) },
        ]
      : []),
  ];

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{checking ? "Is this right?" : "Add opening stock"}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">{checking ? "It goes into the stock history, and history cannot be erased." : "Enter what is on your shelves today."}</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-5 overflow-y-auto px-6 py-5 max-md:px-4">
        {checking ? (
          <dl className="divide-y divide-line border-y border-line text-sm">
            {summary.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-bold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <>
            <Field compact name="productId" label="Product" error={errors.productId}>
              <Dropdown
                compact
                name="productId"
                label="Product"
                value={values.productId}
                placeholder="Choose a product"
                searchPlaceholder="Search products"
                options={products.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
                onChange={(value) => change("productId", value)}
                invalid={Boolean(errors.productId)}
              />
            </Field>
            <Field compact name="warehouseId" label="Warehouse" error={errors.warehouseId}>
              <Dropdown
                compact
                name="warehouseId"
                label="Warehouse"
                value={values.warehouseId}
                placeholder="Choose a warehouse"
                options={warehouses.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(value) => change("warehouseId", value)}
                invalid={Boolean(errors.warehouseId)}
              />
            </Field>
            <Field compact name="quantity" label={unit ? `Quantity (${unit})` : "Quantity"} error={errors.quantity}>
              <input {...control("quantity")} type="text" inputMode="decimal" placeholder="0" autoComplete="off" />
            </Field>
            {product?.tracksExpiry && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 max-sm:grid-cols-1">
                <Field compact name="batchNumber" label="Batch number" error={errors.batchNumber}>
                  <input {...control("batchNumber")} type="text" maxLength={40} placeholder="Printed on the box" autoComplete="off" />
                </Field>
                <Field compact name="expiryDate" label="Expiry date" error={errors.expiryDate}>
                  <input {...control("expiryDate")} type="date" min="2000-01-01" max="2099-12-31" />
                </Field>
              </div>
            )}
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
            {pending ? "Saving…" : checking ? "Yes, add it" : "Continue"}
          </Button>
        </div>
      </div>
    </form>
  );
}
