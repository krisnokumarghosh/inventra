"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import RowMenu from "@/components/dashboard/list/RowMenu";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { removeSupplierProduct, saveSupplierPrice } from "@/lib/actions/supplier";
import { priceTypingError, unitOf } from "@/lib/product";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { priceError, type PriceErrors, type SupplierPrice, type SupplierProductOption } from "@/lib/supplier";
import { successToast } from "@/lib/toasts";

type Target = { supplierId: string; currency: string };

export function AddSupplierProduct({ options, ...target }: Target & { options: SupplierProductOption[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.outline}>
        <Plus aria-hidden="true" className="size-4" /> Add product
      </Button>
      <PriceModal {...target} isOpen={open} onClose={() => setOpen(false)} options={options} />
    </>
  );
}

/** Change the price of one product, or take it off the list. */
export function SupplierPriceActions({ row: { product, price }, supplierName, ...target }: Target & { row: SupplierPrice; supplierName: string }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      <RowMenu
        name={product.name}
        items={[...(product.archived ? [] : [{ id: "price", label: "Change price", icon: Pencil }]), { id: "remove", label: "Remove", icon: Trash2 }]}
        onAction={setOpen}
      />
      <PriceModal {...target} isOpen={open === "price"} onClose={() => setOpen(null)} options={[product]} price={price} />
      <StatusDialog
        isOpen={open === "remove"}
        onClose={() => setOpen(null)}
        icon={Trash2}
        label="Remove"
        name={product.name}
        text={`The price from ${supplierName} is deleted. The product itself stays.`}
        done={`${product.name} was removed from ${supplierName}.`}
        onConfirm={() => removeSupplierProduct(target.supplierId, product.id)}
      />
    </>
  );
}

/** With a `price` it changes that one product, otherwise it adds one of the options. */
type PriceFormProps = Target & { options: SupplierProductOption[]; price?: string; onClose: () => void };

function PriceModal({ isOpen, ...props }: PriceFormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          {props.options.length > 0 ? (
            <PriceForm {...props} />
          ) : (
            <div className="p-6">
              <Modal.Heading className="type-large font-bold text-ink">No products left to add</Modal.Heading>
              <p className="mt-2 text-sm text-muted">Every active product is already on this list. New ones are added on the Products page.</p>
              <div className="mt-5 flex justify-end">
                <Button onPress={props.onClose} className={compactButtonClass.plain}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function PriceForm({ supplierId, currency, options, price: currentPrice, onClose }: PriceFormProps) {
  const isEdit = currentPrice !== undefined;
  const [productId, setProductId] = useState(isEdit ? options[0].id : "");
  const [price, setPrice] = useState(currentPrice ?? "");
  const [errors, setErrors] = useState<PriceErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const product = options.find(({ id }) => id === productId);

  function showErrors(found: PriceErrors) {
    setErrors(found);
    formRef.current?.querySelector<HTMLElement>(found.productId ? "#productId" : "#price")?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found: PriceErrors = { productId: product ? undefined : "Choose a product.", price: priceError(price) };
    if (found.productId || found.price) return showErrors(found);

    setPending(true);
    try {
      const result = await saveSupplierPrice(supplierId, productId, price);
      if (result.success) {
        successToast(isEdit ? `The price of ${product?.name} was changed.` : `${product?.name} was added.`);
        return onClose();
      }
      // While editing there is no product field to show its problem under.
      if (result.errors && !(isEdit && result.errors.productId)) showErrors(result.errors);
      else setFormError(result.errors?.productId ?? result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit}>
      <div className="space-y-5 px-6 py-5 max-md:px-4">
        <div>
          <Modal.Heading className="type-large font-bold text-ink">{isEdit ? "Change the price" : "Add a product"}</Modal.Heading>
          <p className="mt-1 text-sm wrap-anywhere text-muted">{isEdit ? product?.name : "Something you buy from this supplier."}</p>
        </div>
        {!isEdit && (
          <Field compact name="productId" label="Product" error={errors.productId}>
            <Dropdown
              compact
              name="productId"
              label="Product"
              value={productId}
              placeholder="Choose a product"
              searchPlaceholder="Search products"
              options={options.map(({ id, name, sku }) => ({ value: id, label: name, note: sku }))}
              onChange={(value) => {
                setProductId(value);
                setErrors({ ...errors, productId: undefined });
              }}
              invalid={Boolean(errors.productId)}
            />
          </Field>
        )}
        <Field compact name="price" label={`Their price${product ? ` per ${unitOf(product.unit).label.toLowerCase()}` : ""} (${currency})`} error={errors.price}>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoFocus={isEdit}
            placeholder="0.00"
            value={price}
            onChange={(event) => {
              const problem = priceTypingError(event.target.value);
              if (!problem) setPrice(event.target.value);
              setErrors({ ...errors, price: problem });
            }}
            aria-invalid={Boolean(errors.price)}
            aria-describedby={messageId("price")}
            className={compactControlClass}
          />
        </Field>
        {formError && (
          <p role="alert" className="rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-4 max-md:px-4">
        <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
          Cancel
        </Button>
        <Button type="submit" isPending={pending} className={compactButtonClass.main}>
          {pending ? "Saving…" : isEdit ? "Save price" : "Add product"}
        </Button>
      </div>
    </form>
  );
}
