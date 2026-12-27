"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import Field, { messageId } from "@/components/ui/Field";
import { saveWarehouse } from "@/lib/actions/warehouse";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";
import { warehouseErrors, type Warehouse, type WarehouseErrors, type WarehouseInput } from "@/lib/warehouse";

/** Leave `warehouse` out to add a new one. */
type WarehouseFormProps = { warehouse?: Warehouse; onClose: () => void };

export default function WarehouseFormModal({ isOpen, onClose, warehouse }: WarehouseFormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <WarehouseForm warehouse={warehouse} onClose={onClose} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function WarehouseForm({ warehouse, onClose }: WarehouseFormProps) {
  const [values, setValues] = useState<WarehouseInput>({ name: warehouse?.name ?? "", address: warehouse?.address ?? "" });
  const [errors, setErrors] = useState<WarehouseErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(found: WarehouseErrors) {
    setErrors(found);
    formRef.current?.querySelector<HTMLElement>(found.name ? "#name" : "#address")?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = warehouseErrors(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setPending(true);
    try {
      const result = await saveWarehouse(values, warehouse?.id);
      if (result.success) {
        successToast(`${values.name.trim()} was ${warehouse ? "updated" : "added"}.`);
        return onClose();
      }
      if (result.errors) showErrors(result.errors);
      else setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  const control = (field: keyof WarehouseInput) => ({
    id: field,
    name: field,
    type: "text",
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setValues({ ...values, [field]: event.target.value });
      setErrors({ ...errors, [field]: undefined });
    },
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
    className: compactControlClass,
  });

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit}>
      <div className="space-y-5 px-6 py-5 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">{warehouse ? "Edit warehouse" : "Add a warehouse"}</Modal.Heading>
        <Field compact name="name" label="Name" error={errors.name}>
          <input {...control("name")} maxLength={60} placeholder="e.g. Dhaka main store" autoFocus />
        </Field>
        <Field compact name="address" label="Address" error={errors.address}>
          <input {...control("address")} maxLength={200} placeholder="Optional" />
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
          {pending ? "Saving…" : warehouse ? "Save changes" : "Add warehouse"}
        </Button>
      </div>
    </form>
  );
}
