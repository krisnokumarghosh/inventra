"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import Field, { messageId } from "@/components/ui/Field";
import { saveSupplier } from "@/lib/actions/supplier";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { supplierErrors, typingError, type Supplier, type SupplierErrors, type SupplierInput } from "@/lib/supplier";
import { successToast } from "@/lib/toasts";

/** Top to bottom, so the first problem gets the focus. */
const FIELD_ORDER: (keyof SupplierInput)[] = ["name", "contactName", "phone", "email", "address", "deliveryDays", "paymentDays", "note"];

/** Leave `supplier` out to add a new one. */
type SupplierFormProps = { supplier?: Supplier; onClose: () => void };

export default function SupplierFormModal({ isOpen, onClose, supplier }: SupplierFormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-lg rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <SupplierForm supplier={supplier} onClose={onClose} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function SupplierForm({ supplier, onClose }: SupplierFormProps) {
  const [values, setValues] = useState<SupplierInput>({
    name: supplier?.name ?? "",
    contactName: supplier?.contactName ?? "",
    phone: supplier?.phone ?? "",
    email: supplier?.email ?? "",
    address: supplier?.address ?? "",
    note: supplier?.note ?? "",
    deliveryDays: supplier?.deliveryDays?.toString() ?? "",
    paymentDays: supplier?.paymentDays?.toString() ?? "",
  });
  const [errors, setErrors] = useState<SupplierErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(found: SupplierErrors) {
    setErrors(found);
    formRef.current?.querySelector<HTMLElement>(`#${FIELD_ORDER.find((field) => found[field])}`)?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = supplierErrors(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveSupplier(values, supplier?.id);
      if (result.success) {
        successToast(`${values.name.trim()} was ${supplier ? "updated" : "added"}.`);
        return onClose();
      }
      if (result.errors) showErrors(result.errors);
      else setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  const control = (field: keyof SupplierInput) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      const problem = typingError(field, value);
      // Text that does not belong, such as a letter in a number, is not taken over. The message says why.
      if (!problem) setValues({ ...values, [field]: value });
      setErrors({ ...errors, [field]: problem });
    },
    required: field !== "note",
    // These are the supplier's details, so the browser should not fill in the user's own.
    autoComplete: "off",
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
    className: compactControlClass,
  });

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{supplier ? "Edit supplier" : "Add a supplier"}</Modal.Heading>
        <p className="mt-1 text-sm text-muted">Fill in everything except the note.</p>
      </div>

      <div className="grid min-h-0 flex-1 scrollbar-thin grid-cols-2 gap-x-3 gap-y-5 overflow-y-auto px-6 py-5 max-sm:grid-cols-1 max-md:px-4">
        <Field compact name="name" label="Name" error={errors.name}>
          <input {...control("name")} type="text" maxLength={100} placeholder="e.g. Karim Traders" autoFocus />
        </Field>
        <Field compact name="contactName" label="Contact person" error={errors.contactName}>
          <input {...control("contactName")} type="text" maxLength={100} placeholder="Who you talk to" />
        </Field>
        <Field compact name="phone" label="Phone" error={errors.phone}>
          <input {...control("phone")} type="tel" placeholder="+880 1712 345678" />
        </Field>
        <Field compact name="email" label="Email" error={errors.email}>
          <input {...control("email")} type="email" maxLength={254} placeholder="sales@example.com" />
        </Field>
        <div className="col-span-full">
          <Field compact name="address" label="Address" error={errors.address}>
            <input {...control("address")} type="text" maxLength={200} placeholder="Street, city" />
          </Field>
        </div>
        <Field compact name="deliveryDays" label="Delivery time (days)" hint="From order to delivery." error={errors.deliveryDays}>
          <input {...control("deliveryDays")} type="text" inputMode="numeric" placeholder="e.g. 7" />
        </Field>
        <Field compact name="paymentDays" label="Time to pay (days)" hint="0 means at delivery." error={errors.paymentDays}>
          <input {...control("paymentDays")} type="text" inputMode="numeric" placeholder="e.g. 30" />
        </Field>
        <div className="col-span-full">
          <Field compact name="note" label="Note (optional)" error={errors.note}>
            <textarea {...control("note")} rows={2} maxLength={500} placeholder="Anything your team should know" className={`${compactControlClass} h-auto py-2`} />
          </Field>
        </div>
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
            {pending ? "Saving…" : supplier ? "Save changes" : "Add supplier"}
          </Button>
        </div>
      </div>
    </form>
  );
}
