"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button, Modal, Switch } from "@heroui/react";
import { ChevronDown } from "lucide-react";
import PhotoPicker from "@/components/dashboard/products/PhotoPicker";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { saveProduct } from "@/lib/actions/product";
import { categoryOptions, formatMoney, priceTypingError, productErrors, quantityTypingError, unitOf, PRODUCT_UNITS, type Category, type Product, type ProductErrors, type ProductInput } from "@/lib/product";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

/** Top to bottom, so the first problem gets the focus. */
const FIELD_ORDER: (keyof ProductInput)[] = ["variantLabel", "name", "categoryId", "unit", "costPrice", "sellingPrice", "image", "minStock", "maxStock", "sku", "barcode", "description"];
/** These wait behind “More options”, so adding a product stays short. */
const EXTRA_FIELDS: (keyof ProductInput)[] = ["minStock", "maxStock", "sku", "barcode", "description"];

const NO_CATEGORY = "none";

/** Fields that only take numbers. */
const NUMBER_CHECKS: Partial<Record<keyof ProductInput, (value: string) => string | undefined>> = {
  costPrice: priceTypingError,
  sellingPrice: priceTypingError,
  minStock: quantityTypingError,
  maxStock: quantityTypingError,
};

type ProductFormProps = {
  /** Leave it out to add a new product. */
  product?: Product;
  /** Set to add a variant of this product. */
  variantOf?: Product;
  categories: Category[];
  currency: string;
  /** The organization's usual unit, preselected for a new product. */
  defaultUnit?: string;
  onClose: () => void;
};

export default function ProductFormModal({ isOpen, onClose, ...props }: ProductFormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <ProductForm onClose={onClose} {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Mounted only while the modal is open, so it always starts with fresh values. */
function ProductForm({ product, variantOf, categories, currency, defaultUnit, onClose }: ProductFormProps) {
  // A new variant starts as a copy of its parent, without the codes that must be its own.
  const from = product ?? (variantOf && { ...variantOf, sku: "", barcode: "" });
  const parent = variantOf ?? product?.parent ?? null;
  const [values, setValues] = useState<ProductInput>({
    name: from?.name ?? "",
    sku: from?.sku ?? "",
    barcode: from?.barcode ?? "",
    description: from?.description ?? "",
    image: from?.image ?? "",
    categoryId: from?.category?.id ?? "",
    unit: from?.unit ?? ((defaultUnit as ProductInput["unit"]) || "PIECE"),
    costPrice: from?.costPrice ?? "",
    sellingPrice: from?.sellingPrice ?? "",
    minStock: from?.minStock ?? "",
    maxStock: from?.maxStock ?? "",
    tracksExpiry: from?.tracksExpiry ?? false,
    tracksSerial: from?.tracksSerial ?? false,
    parentId: parent?.id ?? "",
    variantLabel: product?.variantLabel ?? "",
  });
  const [errors, setErrors] = useState<ProductErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [showMore, setShowMore] = useState(Boolean(product));
  const formRef = useRef<HTMLFormElement>(null);

  function change<K extends keyof ProductInput>(field: K, value: ProductInput[K]) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFormError("");
  }

  function showErrors(found: ProductErrors) {
    // Drawn at once, so a field behind “More options” exists before it gets the focus.
    flushSync(() => {
      setErrors(found);
      if (EXTRA_FIELDS.some((field) => found[field])) setShowMore(true);
    });
    const first = FIELD_ORDER.find((field) => found[field]);
    formRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = productErrors(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveProduct(values, product?.id);
      if (result.success) {
        successToast(product ? `${values.name.trim()} was updated.` : variantOf ? "The variant was added." : `${values.name.trim()} was added.`);
        return onClose();
      }
      if (result.errors) showErrors(result.errors);
      else {
        setFormError(result.message);
        errorToast(result.message);
      }
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  /** Attributes every text input shares. */
  const control = (field: Exclude<keyof ProductInput, "tracksExpiry" | "tracksSerial">) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const problem = NUMBER_CHECKS[field]?.(event.target.value);
      if (problem) setErrors((previous) => ({ ...previous, [field]: problem }));
      else change(field, event.target.value);
    },
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
    className: compactControlClass,
  });

  const unit = unitOf(values.unit as Product["unit"]);
  const priceProblems = productErrors(values);
  const profit = priceProblems.costPrice || priceProblems.sellingPrice ? null : Number(values.sellingPrice) - Number(values.costPrice);

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{product ? "Edit product" : variantOf ? "Add a variant" : "Add a product"}</Modal.Heading>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-5 overflow-y-auto px-6 py-5 max-md:px-4">
        {parent && (
          <Field compact name="variantLabel" label="Variant" error={errors.variantLabel} hint={variantOf ? `Will be called “${variantOf.name} (${values.variantLabel.trim() || "…"})”.` : undefined}>
            <input {...control("variantLabel")} type="text" maxLength={60} placeholder="e.g. Size M, or Red" autoFocus={Boolean(variantOf)} />
          </Field>
        )}
        {!variantOf && (
          <Field compact name="name" label="Product name" error={errors.name}>
            <input {...control("name")} type="text" maxLength={120} placeholder="e.g. Honey jar 500 g" autoFocus />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-x-3 gap-y-5 max-sm:grid-cols-1">
          <Field compact name="categoryId" label="Category" error={errors.categoryId}>
            <Dropdown
              compact
              name="categoryId"
              label="Category"
              value={values.categoryId || NO_CATEGORY}
              options={[{ value: NO_CATEGORY, label: "No category" }, ...categoryOptions(categories)]}
              onChange={(value) => change("categoryId", value === NO_CATEGORY ? "" : value)}
              invalid={Boolean(errors.categoryId)}
            />
          </Field>
          <Field compact name="unit" label="Sold by" error={errors.unit}>
            <Dropdown compact name="unit" label="Sold by" value={values.unit} options={PRODUCT_UNITS} onChange={(value) => change("unit", value)} invalid={Boolean(errors.unit)} />
          </Field>

          <Field compact name="costPrice" label={`Cost price (${currency})`} error={errors.costPrice}>
            <input {...control("costPrice")} type="text" inputMode="decimal" placeholder="0.00" />
          </Field>
          <Field compact name="sellingPrice" label={`Selling price (${currency})`} error={errors.sellingPrice}>
            <input {...control("sellingPrice")} type="text" inputMode="decimal" placeholder="0.00" />
          </Field>
        </div>

        {profit !== null && (
          <p className={`rounded-lg px-3 py-2 text-sm ${profit < 0 ? "bg-yellow-100" : "bg-green-50"}`}>
            {profit < 0 ? "Check the prices: you lose " : "You earn "}
            <strong>{formatMoney(Math.abs(profit), currency)}</strong> on each {unit.label.toLowerCase()}.
          </p>
        )}

        <PhotoPicker value={values.image} onChange={(image) => change("image", image)} error={errors.image} />

        <Button
          type="button"
          variant="ghost"
          aria-expanded={showMore}
          onPress={() => setShowMore(!showMore)}
          className="h-9 min-w-0 cursor-pointer gap-1.5 rounded-lg px-2 -ml-2 text-sm font-bold text-green"
        >
          {showMore ? "Fewer options" : "More options"}
          <ChevronDown aria-hidden="true" className={`size-4 transition-transform duration-300 ${showMore ? "rotate-180" : ""}`} />
        </Button>

        {showMore && (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 max-sm:grid-cols-1">
              <Field compact name="minStock" label={`Minimum stock (${unit.note})`} error={errors.minStock}>
                <input {...control("minStock")} type="text" inputMode="decimal" placeholder="0" />
              </Field>
              <Field compact name="maxStock" label={`Maximum stock (${unit.note})`} error={errors.maxStock}>
                <input {...control("maxStock")} type="text" inputMode="decimal" placeholder="No limit" />
              </Field>
              <Field compact name="sku" label="SKU" error={errors.sku}>
                <input {...control("sku")} type="text" maxLength={40} placeholder="Made for you if left empty" autoComplete="off" />
              </Field>
              <Field compact name="barcode" label="Barcode" error={errors.barcode}>
                <input {...control("barcode")} type="text" maxLength={40} placeholder="Optional" autoComplete="off" />
              </Field>
            </div>

            <Field compact name="description" label="Description" error={errors.description}>
              <textarea {...control("description")} rows={3} maxLength={1000} placeholder="Optional" className={`${compactControlClass} h-auto resize-y py-2`} />
            </Field>

            <Switch isSelected={values.tracksExpiry} onChange={(selected) => change("tracksExpiry", selected)}>
              <Switch.Content className="text-sm font-bold text-ink">
                <Switch.Control className="data-[selected=true]:bg-green">
                  <Switch.Thumb />
                </Switch.Control>
                This product has an expiry date
              </Switch.Content>
            </Switch>

            <Switch isSelected={values.tracksSerial} onChange={(selected) => change("tracksSerial", selected)}>
              <Switch.Content className="text-sm font-bold text-ink">
                <Switch.Control className="data-[selected=true]:bg-green">
                  <Switch.Thumb />
                </Switch.Control>
                Each unit has a serial number
              </Switch.Content>
            </Switch>
            <p className="text-sm text-muted">Both settings are locked once the product has stock. Serial numbers are entered when goods are received and chosen when they are sent.</p>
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
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : product ? "Save changes" : variantOf ? "Add variant" : "Add product"}
          </Button>
        </div>
      </div>
    </form>
  );
}
