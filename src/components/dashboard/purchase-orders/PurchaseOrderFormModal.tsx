"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Spinner } from "@heroui/react";
import { Trash2 } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadOrderOptions, savePurchaseOrder } from "@/lib/actions/purchase-order";
import { firstInvalid } from "@/lib/focus";
import { formatMoney, priceTypingError, quantityTypingError, unitOf } from "@/lib/product";
import { purchaseOrderErrors, totalOf, type OrderLineInput, type PurchaseOrderDetails, type PurchaseOrderErrors, type PurchaseOrderOptions } from "@/lib/purchase-order";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

/** Leave `order` out to create one. `supplierId` picks the supplier straight away. */
type FormProps = {
  currency: string;
  /** Today where the organization is. */
  today: string;
  order?: PurchaseOrderDetails;
  supplierId?: string;
  /** Where to go after creating, such as "/dashboard/owner/purchase-orders". */
  base: string;
  onClose: () => void;
};

export default function PurchaseOrderFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-2xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <OrderForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

type Suppliers = PurchaseOrderOptions["suppliers"];

/** Fetches the choices each time the form opens, so prices are current. */
function OrderForm(props: FormProps) {
  const [suppliers, setSuppliers] = useState<Suppliers | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadOrderOptions().then(
      (options) => !closed && setSuppliers(options.suppliers),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  if (suppliers && (suppliers.length > 0 || props.order)) return <OrderFields {...props} suppliers={suppliers} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">{suppliers ? "Add a supplier first" : "New order"}</Modal.Heading>
      {suppliers ? (
        <p className="mt-2 text-sm text-muted">An order goes to a supplier. Add one on the Suppliers page, with the products they sell.</p>
      ) : failed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Could not load your suppliers. Check your connection and try again.
        </p>
      ) : (
        <div className="grid place-items-center py-8">
          <Spinner color="current" aria-label="Loading suppliers" />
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

/** The date a delivery would arrive if ordered today. */
const arrivalDate = (today: string, days: number | null) => (days === null ? "" : new Date(Date.parse(today) + days * 86_400_000).toISOString().slice(0, 10));

/** The products of a supplier that are running low, ready to order. */
const lowLines = (supplier: Suppliers[number] | undefined): OrderLineInput[] =>
  (supplier?.products ?? []).filter(({ suggested }) => suggested !== null).map(({ id, suggested, price }) => ({ productId: id, quantity: suggested ?? "", price }));

function OrderFields({ suppliers, currency, today, order, supplierId: asked, base, onClose }: FormProps & { suppliers: Suppliers }) {
  const preselected = order ? undefined : suppliers.find(({ id }) => id === asked);
  const [supplierId, setSupplierId] = useState(order?.order.supplier.id ?? preselected?.id ?? "");
  const [expectedDate, setExpectedDate] = useState(order ? (order.order.expectedDate?.slice(0, 10) ?? "") : arrivalDate(today, preselected?.deliveryDays ?? null));
  const [note, setNote] = useState(order?.order.note ?? "");
  const [lines, setLines] = useState<OrderLineInput[]>(order ? order.items.map(({ productId, quantity, price }) => ({ productId, quantity, price })) : lowLines(preselected));
  const [errors, setErrors] = useState<PurchaseOrderErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const supplier = suppliers.find(({ id }) => id === supplierId);
  const products = new Map(supplier?.products.map((product) => [product.id, product]));
  const remaining = (supplier?.products ?? []).filter(({ id }) => !lines.some((line) => line.productId === id));
  const complete = lines.filter(({ quantity, price }) => /^\d+(\.\d*)?$/.test(quantity) && /^\d+(\.\d*)?$/.test(price));

  function chooseSupplier(id: string) {
    const next = suppliers.find((option) => option.id === id);
    setSupplierId(id);
    setLines(lowLines(next));
    setExpectedDate(arrivalDate(today, next?.deliveryDays ?? null));
    setErrors({});
  }

  function changeLine(productId: string, field: "quantity" | "price", value: string) {
    const problem = field === "price" ? priceTypingError(value) : quantityTypingError(value);
    if (!problem) setLines(lines.map((line) => (line.productId === productId ? { ...line, [field]: value } : line)));
    setErrors({ ...errors, line: { ...errors.line, [productId]: { ...errors.line?.[productId], [field]: problem } } });
  }

  function showErrors(found: PurchaseOrderErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#supplierId")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input = { supplierId, expectedDate, note, lines };
    const units = new Map(supplier?.products.map(({ id, unit }) => [id, unit]));
    const found = purchaseOrderErrors(input, units, today);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await savePurchaseOrder(input, order?.order.id);
      if (result.success) {
        successToast(order ? "The order was updated." : "The order was saved as a draft.");
        onClose();
        if (!order) router.push(`${base}/${result.id}`);
        return;
      }
      if (result.errors) showErrors(result.errors);
      // Line problems show on their lines, everything else needs saying here.
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{order ? "Edit order" : "New order"}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">It is saved as a draft. Nothing is ordered until you mark it as ordered.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field compact name="supplierId" label="Supplier" error={errors.supplierId}>
            {order ? (
              <p id="supplierId" className="flex h-10 items-center text-sm">
                {order.order.supplier.name}
              </p>
            ) : (
              <Dropdown
                compact
                name="supplierId"
                label="Supplier"
                value={supplierId}
                placeholder="Choose a supplier"
                searchPlaceholder="Search suppliers"
                options={suppliers.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={chooseSupplier}
                invalid={Boolean(errors.supplierId)}
              />
            )}
          </Field>
          <Field compact name="expectedDate" label="Expected delivery (optional)" error={errors.expectedDate}>
            <input
              id="expectedDate"
              type="date"
              min={today}
              value={expectedDate}
              onChange={(event) => {
                setExpectedDate(event.target.value);
                setErrors({ ...errors, expectedDate: undefined });
              }}
              aria-invalid={Boolean(errors.expectedDate)}
              aria-describedby={messageId("expectedDate")}
              className={compactControlClass}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-bold">Products</legend>
          {!order && lowLines(supplier).length > 0 && <p className="mt-0.5 text-sm text-muted">Products running low are filled in. Change or remove them as you like.</p>}
          {lines.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const product = products.get(line.productId) ?? order?.items.find(({ productId }) => productId === line.productId);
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
                      {input("price", `Price (${currency})`)}
                      <p className="w-24 pb-2.5 text-right text-sm tabular-nums">{complete.includes(line) ? formatMoney(totalOf([line]), currency) : "—"}</p>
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

          {!supplier ? (
            !order && <p className="mt-2 text-sm text-muted">Choose a supplier to see what they sell.</p>
          ) : supplier.products.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Nothing is listed for this supplier. Add their products and prices on the supplier’s page first.</p>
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
                  options={remaining.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
                  onChange={(id) => {
                    const product = products.get(id);
                    if (product) setLines([...lines, { productId: id, quantity: product.suggested ?? "", price: product.price }]);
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
            onChange={(event) => setNote(event.target.value)}
            aria-describedby={messageId("note")}
            placeholder="Anything about this order"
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
