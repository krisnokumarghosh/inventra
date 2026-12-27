"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import SerialPicker from "@/components/dashboard/serials/SerialPicker";
import { changeDispatch } from "@/lib/actions/dispatch";
import type { SerialChoice } from "@/lib/dispatch";
import { compactButtonClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

type SerialSendProps = { id: string; code: string; serials: SerialChoice[]; onClose: () => void };

/** Sending a parcel with serial-numbered goods: name the units that leave, then confirm. */
export default function SerialSendModal({ isOpen, onClose, ...props }: SerialSendProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-ink/60">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-md rounded-2xl! bg-paper p-0 font-medium text-ink">
          <SendForm onClose={onClose} {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function SendForm({ id, code, serials, onClose }: SerialSendProps) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const count = (product: SerialChoice) => product.options.filter((option) => chosen.includes(option.id)).length;
  const complete = serials.every((product) => count(product) === product.needed);

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !complete) return;
    setPending(true);
    setError("");
    try {
      const result = await changeDispatch(id, "send", chosen);
      if (result.success) {
        successToast(`${code} was sent.`);
        return onClose();
      }
      setError(result.message);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">Send {code}?</Modal.Heading>
        <p className="mt-1 text-sm text-muted">Tick the serial numbers in the parcel. The stock leaves the warehouse and this cannot be undone.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-5 overflow-y-auto px-6 py-4 text-sm max-md:px-4">
        {serials.map((product) => (
          <SerialPicker
            key={product.productId}
            title={product.product}
            note={product.needed < product.quantity && `. The other ${product.quantity - product.needed} have no serial number on record.`}
            options={product.options}
            chosen={chosen}
            max={product.needed}
            onChange={setChosen}
          />
        ))}
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        <p role="alert" className="text-sm text-danger not-empty:mb-3">
          {error}
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
            Not yet
          </Button>
          <Button type="submit" isDisabled={!complete} isPending={pending} className={compactButtonClass.main}>
            {pending ? "Saving…" : "Send"}
          </Button>
        </div>
      </div>
    </form>
  );
}
