"use client";

import { useState } from "react";
import { AlertDialog, Button } from "@heroui/react";
import type { LucideIcon } from "lucide-react";
import { compactButtonClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

type StatusDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  icon: LucideIcon;
  /** Text of the button, and the first word of the question. */
  label: string;
  /** Text of the button that changes nothing. */
  back?: string;
  name: string;
  text: string;
  done: string;
  onConfirm: () => Promise<{ success: true } | { success: false; message: string }>;
};

/** Asks before something's status is changed. */
export default function StatusDialog({ isOpen, onClose, icon: Icon, label, back = "Cancel", name, text, done, onConfirm }: StatusDialogProps) {
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      const result = await onConfirm();
      if (result.success) {
        successToast(done);
        onClose();
      } else errorToast(result.message);
    } catch {
      errorToast("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={(next) => !next && onClose()} isDismissable={!pending} isKeyboardDismissDisabled={pending} className="bg-forest/65 backdrop-blur-[2px]">
      <AlertDialog.Container placement="center">
        <AlertDialog.Dialog className="w-full max-w-sm rounded-2xl! border border-line bg-surface-raised p-6 text-center font-medium text-ink shadow-xl">
          <span aria-hidden="true" className="mx-auto grid size-11 place-items-center rounded-xl bg-yellow text-on-accent">
            <Icon className="size-5" />
          </span>
          <AlertDialog.Heading className="type-large mt-4 font-bold text-ink">
            {label} {name}?
          </AlertDialog.Heading>
          <p className="mt-2 text-sm text-balance text-muted">{text}</p>
          <div className="mt-5 flex gap-2">
            <Button isDisabled={pending} onPress={onClose} className={`${compactButtonClass.plain} flex-1`}>
              {back}
            </Button>
            <Button isPending={pending} onPress={confirm} className={`${compactButtonClass.main} flex-1`}>
              {pending ? "Saving…" : label}
            </Button>
          </div>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
