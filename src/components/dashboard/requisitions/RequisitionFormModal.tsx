"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Spinner } from "@heroui/react";
import { Trash2 } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadRequestOptions, saveRequest } from "@/lib/actions/purchase-request";
import { firstInvalid } from "@/lib/focus";
import { quantityTypingError, unitOf } from "@/lib/product";
import { MAX_REQUEST_NOTE, requestErrors, type RequestErrors, type RequestLineInput, type RequestOptions } from "@/lib/purchase-request";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

type FormProps = {
  /** Where to go after creating, such as "/dashboard/owner/requisitions". */
  base: string;
  onClose: () => void;
};

export default function RequisitionFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-2xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <RequestForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Fetches the products each time the form opens, so the list is current. */
function RequestForm(props: FormProps) {
  const [options, setOptions] = useState<RequestOptions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadRequestOptions().then(
      (loaded) => !closed && setOptions(loaded),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  if (options && options.products.length > 0) return <RequestFields {...props} products={options.products} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">New purchase request</Modal.Heading>
      {options ? (
        <p className="mt-2 text-sm text-muted">There are no active products to request. Add products on the Products page first.</p>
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

type Product = RequestOptions["products"][number];

function RequestFields({ products, base, onClose }: FormProps & { products: Product[] }) {
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<RequestLineInput[]>([]);
  const [errors, setErrors] = useState<RequestErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  const byId = new Map(products.map((product) => [product.id, product]));
  const remaining = products.filter(({ id }) => !lines.some((line) => line.productId === id));

  function changeQuantity(productId: string, value: string) {
    const problem = quantityTypingError(value);
    if (!problem) setLines(lines.map((line) => (line.productId === productId ? { ...line, quantity: value } : line)));
    setErrors({ ...errors, line: { ...errors.line, [productId]: { ...errors.line?.[productId], quantity: problem } } });
  }

  function showErrors(found: RequestErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#note")?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input = { note, lines };
    const found = requestErrors(input, new Map(products.map(({ id, unit }) => [id, unit])));
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveRequest(input);
      if (result.success) {
        successToast("The purchase request was sent for approval.");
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
        <Modal.Heading className="type-large font-bold text-ink">New purchase request</Modal.Heading>
        <p className="mt-1 text-sm text-muted">It goes to an owner or admin for approval. Nothing is ordered from a supplier.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <fieldset>
          <legend className="text-sm font-bold">Products</legend>
          {lines.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const product = byId.get(line.productId);
                const name = product?.name ?? "Product";
                const unit = product ? unitOf(product.unit).note : "";
                const problems = errors.line?.[line.productId];
                const errorId = messageId(`line-${line.productId}`);

                return (
                  <li key={line.productId} className="py-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="min-w-40 flex-1 self-center">
                        <p className="text-sm font-bold wrap-anywhere">{name}</p>
                        {product && <p className="text-xs text-muted wrap-anywhere">{product.sku}</p>}
                      </div>
                      <label className="block w-32 text-xs text-muted">
                        {`Quantity${unit ? ` (${unit})` : ""}`}
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={line.quantity}
                          onChange={(event) => changeQuantity(line.productId, event.target.value)}
                          aria-label={`Quantity of ${name}`}
                          aria-invalid={Boolean(problems?.quantity || problems?.productId)}
                          aria-describedby={errorId}
                          className={`${compactControlClass} mt-1`}
                        />
                      </label>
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
                      {[problems?.productId, problems?.quantity].filter(Boolean).join(" ")}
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
                  if (byId.has(id)) setLines([...lines, { productId: id, quantity: "" }]);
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
            maxLength={MAX_REQUEST_NOTE}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setErrors({ ...errors, note: undefined });
            }}
            aria-describedby={messageId("note")}
            placeholder="Why these products are needed"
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
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Sending…" : "Send for approval"}
          </Button>
        </div>
      </div>
    </form>
  );
}
