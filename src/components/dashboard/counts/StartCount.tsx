"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import Dropdown from "@/components/ui/Dropdown";
import Field from "@/components/ui/Field";
import { startCount } from "@/lib/actions/count";
import { compactButtonClass } from "@/lib/styles";

/** `base` is the address of the counts list, so the new count opens once it exists. */
export default function StartCount({ warehouses, base }: { warehouses: { id: string; name: string }[]; base: string }) {
  const [open, setOpen] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!warehouseId) return setError("Choose a warehouse.");
    setError("");
    setPending(true);
    try {
      const result = await startCount(warehouseId);
      if (result.success) return router.push(`${base}/${result.id}`);
      setError(result.message);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Start a count
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={setOpen} isDismissable={false} className="bg-ink/60">
        <Modal.Container placement="center">
          <Modal.Dialog className="w-full max-w-md rounded-2xl! bg-paper p-0 font-medium text-ink">
            <form noValidate onSubmit={handleSubmit}>
              <div className="space-y-5 px-6 py-5 max-md:px-4">
                <div>
                  <Modal.Heading className="type-large font-bold text-ink">Start a count</Modal.Heading>
                  <p className="mt-1 text-sm text-muted">What the system says is available now is noted down. Try not to move stock until you have counted.</p>
                </div>
                <Field compact name="warehouse" label="Warehouse" error={error}>
                  <Dropdown
                    compact
                    name="warehouse"
                    label="Warehouse"
                    value={warehouseId}
                    placeholder="Choose a warehouse"
                    options={warehouses.map(({ id, name }) => ({ value: id, label: name }))}
                    onChange={(value) => {
                      setWarehouseId(value);
                      setError("");
                    }}
                    invalid={Boolean(error)}
                  />
                </Field>
              </div>
              <div className="flex justify-end gap-2 border-t border-line px-6 py-4 max-md:px-4">
                <Button type="button" isDisabled={pending} onPress={() => setOpen(false)} className={compactButtonClass.plain}>
                  Cancel
                </Button>
                <Button type="submit" isPending={pending} className={compactButtonClass.main}>
                  {pending ? "Starting…" : "Start counting"}
                </Button>
              </div>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
