"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Spinner } from "@heroui/react";
import { Trash2 } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadSalesOptions, saveSalesOrder } from "@/lib/actions/sales-order";
import { firstInvalid } from "@/lib/focus";
import { formatMoney, priceTypingError, quantityTypingError, unitOf } from "@/lib/product";
import { totalOf } from "@/lib/purchase-order";
import { salesOrderErrors, type SalesLineInput, type SalesOptions, type SalesOrderDetails, type SalesOrderErrors, type SalesOrderInput } from "@/lib/sales-order";
import { formatQuantity } from "@/lib/stock";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** Leave `order` out to create one. `base` is where to go after creating. */
type FormProps = { currency: string; today: string; base: string; order?: SalesOrderDetails; onClose: () => void };

export default function SalesOrderFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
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

/** Fetches the choices each time the form opens, so prices and amounts are current. */
function Loader(props: FormProps) {
  const [options, setOptions] = useState<SalesOptions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadSalesOptions().then(
      (found) => !closed && setOptions(found),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  if (options && options.warehouses.length > 0 && options.products.length > 0) return <Fields {...props} {...options} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">{props.order ? "Edit order" : "New sales order"}</Modal.Heading>
      {options ? (
        <p className="mt-2 text-sm text-muted">{options.warehouses.length === 0 ? "Add a warehouse first." : "Add a product first."}</p>
      ) : failed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Could not load your products. Check your connection and try again.
        </p>
      ) : (
        <div className="grid place-items-center py-8">
          <Spinner color="current" aria-label="Loading products" />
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

function Fields({ warehouses, products, currency, today, base, order, onClose }: FormProps & SalesOptions) {
  const [input, setInput] = useState<SalesOrderInput>(() => ({
    customerName: order?.order.customerName ?? "",
    customerPhone: order?.order.customerPhone ?? "",
    warehouseId: order?.order.warehouse.id ?? (warehouses.length === 1 ? warehouses[0].id : ""),
    dueDate: order?.order.dueDate?.slice(0, 10) ?? "",
    note: order?.order.note ?? "",
    lines: order?.items.map(({ productId, quantity, price }) => ({ productId, quantity, price })) ?? [],
  }));
  const [errors, setErrors] = useState<SalesOrderErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const { lines, warehouseId } = input;
  const byId = new Map(products.map((product) => [product.id, product]));
  const remaining = products.filter(({ id }) => !lines.some((line) => line.productId === id));
  const complete = lines.filter(({ quantity, price }) => /^\d+(\.\d*)?$/.test(quantity) && /^\d+(\.\d*)?$/.test(price));

  function set(field: "customerName" | "customerPhone" | "warehouseId" | "dueDate" | "note", value: string) {
    setInput({ ...input, [field]: value });
    setErrors({ ...errors, [field]: undefined });
  }

  function changeLine(productId: string, field: keyof SalesLineInput, value: string) {
    const problem = field === "price" ? priceTypingError(value) : quantityTypingError(value);
    if (!problem) setInput({ ...input, lines: lines.map((line) => (line.productId === productId ? { ...line, [field]: value } : line)) });
    setErrors({ ...errors, line: { ...errors.line, [productId]: { ...errors.line?.[productId], [field]: problem } } });
  }

  function showErrors(found: SalesOrderErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#warehouseId")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = salesOrderErrors(input, new Map(products.map(({ id, unit }) => [id, unit])), today);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveSalesOrder(input, order?.order.id);
      if (result.success) {
        successToast(order ? "The order was updated." : "The order was saved as a draft.");
        onClose();
        if (!order) router.push(`${base}/${result.id}`);
        return;
      }
      if (result.errors) showErrors(result.errors);
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  const textField = (field: "customerName" | "customerPhone" | "dueDate", label: string, type: string) => (
    <Field compact name={field} label={label} error={errors[field]}>
      <input
        id={field}
        type={type}
        min={type === "date" ? today : undefined}
        autoComplete="off"
        value={input[field]}
        onChange={(event) => set(field, event.target.value)}
        aria-invalid={Boolean(errors[field])}
        aria-describedby={messageId(field)}
        className={compactControlClass}
      />
    </Field>
  );

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{order ? "Edit order" : "New sales order"}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">It is saved as a draft. No stock is held until you confirm it.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {textField("customerName", "Customer", "text")}
          {textField("customerPhone", "Phone (optional)", "tel")}
          <Field compact name="warehouseId" label="Send from" error={errors.warehouseId}>
            <Dropdown
              compact
              name="warehouseId"
              label="Send from"
              value={warehouseId}
              placeholder="Choose a warehouse"
              options={warehouses.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(id) => set("warehouseId", id)}
              invalid={Boolean(errors.warehouseId)}
            />
          </Field>
          {textField("dueDate", "Needed by (optional)", "date")}
        </div>

        <fieldset>
          <legend className="text-sm font-bold">Products</legend>
          {lines.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const product = byId.get(line.productId);
                const name = product?.name ?? order?.items.find(({ productId }) => productId === line.productId)?.name ?? "Product";
                const unit = product ? unitOf(product.unit).note : "";
                const available = product?.available[warehouseId] ?? "0";
                const short = Boolean(warehouseId) && Number(line.quantity) > Number(available);
                const problems = errors.line?.[line.productId];
                const errorId = messageId(`line-${line.productId}`);
                const field = (key: "quantity" | "price", label: string) => (
                  <label className="block w-28 text-xs text-muted">
                    {label}
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={line[key]}
                      onChange={(event) => changeLine(line.productId, key, event.target.value)}
                      aria-label={`${label} of ${name}`}
                      aria-invalid={Boolean(problems?.[key])}
                      aria-describedby={errorId}
                      className={`${compactControlClass} mt-1`}
                    />
                  </label>
                );

                return (
                  <li key={line.productId} className="py-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="min-w-40 flex-1 self-center text-sm">
                        <p className="font-bold wrap-anywhere">{name}</p>
                        {warehouseId && (
                          <p className={short ? "font-bold text-danger" : "text-muted"}>
                            {formatQuantity(available)} {unit} available{short && ", the rest is a backorder"}
                          </p>
                        )}
                      </div>
                      {field("quantity", `Quantity${unit && ` (${unit})`}`)}
                      {field("price", `Price (${currency})`)}
                      <p className="w-24 pb-2.5 text-right text-sm tabular-nums">{complete.includes(line) ? formatMoney(totalOf([line]), currency) : "—"}</p>
                      <Button
                        isIconOnly
                        aria-label={`Remove ${name}`}
                        onPress={() => setInput({ ...input, lines: lines.filter(({ productId }) => productId !== line.productId) })}
                        className="size-10 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:bg-mist hover:text-ink data-[hovered=true]:bg-mist"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                    <p id={errorId} className="text-sm text-danger not-empty:mt-2">
                      {[problems?.quantity, problems?.price].filter(Boolean).join(" ")}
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
                  setInput({ ...input, lines: [...lines, { productId: id, quantity: "", price: byId.get(id)?.price ?? "" }] });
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
            value={input.note}
            onChange={(event) => set("note", event.target.value)}
            aria-describedby={messageId("note")}
            placeholder="Delivery address or anything else"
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
            Total <strong className="tabular-nums">{formatMoney(totalOf(complete), currency)}</strong>
          </p>
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : order ? "Save changes" : "Save draft"}
          </Button>
        </div>
      </div>
    </form>
  );
}
