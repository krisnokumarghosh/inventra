"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Spinner } from "@heroui/react";
import { Trash2 } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadQuotationOptions, saveQuotation } from "@/lib/actions/quotation";
import { firstInvalid } from "@/lib/focus";
import { formatMoney, priceTypingError, quantityTypingError, unitOf } from "@/lib/product";
import { totalOf } from "@/lib/purchase-order";
import { quotationErrors, type QuotationErrors, type QuotationLineInput, type QuotationOptions } from "@/lib/quotation";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

type FormProps = {
  currency: string;
  /** Today where the organization is. */
  today: string;
  /** Where to go after recording, such as "/dashboard/owner/quotations". */
  base: string;
  onClose: () => void;
};

export default function QuotationFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-2xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <QuotationForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Fetches suppliers and products each time the form opens, so they are current. */
function QuotationForm(props: FormProps) {
  const [options, setOptions] = useState<QuotationOptions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadQuotationOptions().then(
      (loaded) => !closed && setOptions(loaded),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  const suppliers = options?.suppliers.filter(({ status }) => status === "ACTIVE") ?? [];
  if (options && suppliers.length > 0 && options.products.length > 0) return <QuotationFields {...props} options={options} suppliers={suppliers} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">{options ? "Nothing to quote yet" : "New quotation"}</Modal.Heading>
      {options ? (
        <p className="mt-2 text-sm text-muted">
          {suppliers.length === 0
            ? "A quotation comes from a supplier. Add an active supplier on the Suppliers page first."
            : "A quotation prices products. Add active products on the Products page first."}
        </p>
      ) : failed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Could not load suppliers and products. Check your connection and try again.
        </p>
      ) : (
        <div className="grid place-items-center py-8">
          <Spinner color="current" aria-label="Loading suppliers and products" />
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

type Suppliers = QuotationOptions["suppliers"];

function QuotationFields({ options, suppliers, currency, today, base, onClose }: FormProps & { options: QuotationOptions; suppliers: Suppliers }) {
  const [supplierId, setSupplierId] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<QuotationLineInput[]>([]);
  const [errors, setErrors] = useState<QuotationErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const products = new Map(options.products.map((product) => [product.id, product]));
  const remaining = options.products.filter(({ id }) => !lines.some((line) => line.productId === id));
  const complete = lines.filter(({ quantity, price }) => /^\d+(\.\d*)?$/.test(quantity) && /^\d+(\.\d*)?$/.test(price));

  function changeLine(productId: string, field: "quantity" | "price", value: string) {
    const problem = field === "price" ? priceTypingError(value) : quantityTypingError(value);
    if (!problem) setLines(lines.map((line) => (line.productId === productId ? { ...line, [field]: value } : line)));
    setErrors({ ...errors, line: { ...errors.line, [productId]: { ...errors.line?.[productId], [field]: problem } } });
  }

  function showErrors(found: QuotationErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#supplierId")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input = { supplierId, validUntil, note, lines };
    const units = new Map(options.products.map(({ id, unit }) => [id, unit]));
    const found = quotationErrors(input, units, today);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveQuotation(input);
      if (result.success) {
        successToast("The quotation was recorded.");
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
        <Modal.Heading className="type-large font-bold text-ink">New quotation</Modal.Heading>
        <p className="mt-1 text-sm text-muted">Record the prices a supplier offered. It stays open until it is accepted or rejected. Accepting does not create an order.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field compact name="supplierId" label="Supplier" error={errors.supplierId}>
            <Dropdown
              compact
              name="supplierId"
              label="Supplier"
              value={supplierId}
              placeholder="Choose a supplier"
              searchPlaceholder="Search suppliers"
              options={suppliers.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(id) => {
                setSupplierId(id);
                setErrors({ ...errors, supplierId: undefined });
              }}
              invalid={Boolean(errors.supplierId)}
            />
          </Field>
          <Field compact name="validUntil" label="Prices valid until" error={errors.validUntil}>
            <input
              id="validUntil"
              type="date"
              min={today}
              value={validUntil}
              onChange={(event) => {
                setValidUntil(event.target.value);
                setErrors({ ...errors, validUntil: undefined });
              }}
              aria-invalid={Boolean(errors.validUntil)}
              aria-describedby={messageId("validUntil")}
              className={compactControlClass}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-bold">Products and prices</legend>
          {lines.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const product = products.get(line.productId);
                const name = product?.name ?? "Product";
                const unit = product ? unitOf(product.unit).note : "";
                const problems = errors.line?.[line.productId];
                const message = [problems?.productId, problems?.quantity, problems?.price].filter(Boolean).join(" ");
                const errorId = messageId(`line-${line.productId}`);
                const input = (field: "quantity" | "price", label: string) => (
                  <label className="block w-28 text-xs text-muted">
                    {label}
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={line[field]}
                      onChange={(event) => changeLine(line.productId, field, event.target.value)}
                      aria-label={`${label} of ${name}`}
                      aria-invalid={Boolean(problems?.[field])}
                      aria-describedby={errorId}
                      className={`${compactControlClass} mt-1`}
                    />
                  </label>
                );

                return (
                  <li key={line.productId} className="py-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <p className="min-w-40 flex-1 self-center text-sm font-bold wrap-anywhere">{name}</p>
                      {input("quantity", `Quantity${unit && ` (${unit})`}`)}
                      {input("price", `Unit price (${currency})`)}
                      <p className="w-24 pb-2.5 text-right text-sm tabular-nums">
                        {complete.includes(line) ? formatMoney(totalOf([line]), currency) : "—"}
                      </p>
                      <Button
                        isIconOnly
                        aria-label={`Remove ${name}`}
                        onPress={() => setLines(lines.filter(({ productId }) => productId !== line.productId))}
                        className="size-10 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:bg-mist hover:text-ink data-[hovered=true]:bg-mist"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                    <p id={errorId} className="text-sm text-danger not-empty:mt-2">
                      {message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          {remaining.length > 0 && (
            <div className="mt-3">
              <Dropdown
                compact
                name="addProduct"
                label="Add a product"
                value=""
                placeholder="Add a product"
                searchPlaceholder="Search products"
                options={remaining.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
                onChange={(id) => {
                  setLines([...lines, { productId: id, quantity: "", price: "" }]);
                  setErrors({ ...errors, lines: undefined });
                }}
              />
            </div>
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
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={messageId("note")}
            placeholder="Delivery terms, payment terms, anything about this offer"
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
        <div className="flex flex-wrap items-center justify-end gap-2">
          <p className="mr-auto text-sm">
            Total of lines <strong className="tabular-nums">{formatMoney(totalOf(complete), currency)}</strong>
          </p>
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : "Record quotation"}
          </Button>
        </div>
      </div>
    </form>
  );
}
