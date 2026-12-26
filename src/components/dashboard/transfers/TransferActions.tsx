"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, Check, PackageX, Plus, Send, X, type LucideIcon } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import TransferFormModal from "@/components/dashboard/transfers/TransferFormModal";
import type { MemberRole, TransferStatus } from "@/generated/prisma/enums";
import { changeTransfer } from "@/lib/actions/transfer";
import { compactButtonClass } from "@/lib/styles";
import { TRANSFER_ACTIONS, canApproveTransfers, transferCode, type TransferAction } from "@/lib/transfer";
import { useAddForm } from "@/lib/use-add-form";

/** Opens with "?new=1" in the address too. */
export function NewTransfer({ base }: { base: string }) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> New transfer
      </Button>
      <TransferFormModal base={base} isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

type Step = Exclude<TransferAction, "receive">;

/** In the order the buttons are shown. */
const STEPS: { action: Step; label: string; icon: LucideIcon; main?: boolean; back: string; text: string; done: string }[] = [
  { action: "cancel", label: "Cancel transfer", icon: Ban, back: "Keep it", text: "This cannot be undone. No stock has moved.", done: "was cancelled." },
  { action: "reject", label: "Reject", icon: X, back: "Back", text: "This cannot be undone. No stock will move.", done: "was rejected." },
  { action: "approve", label: "Approve", icon: Check, main: true, back: "Not yet", text: "It can then be sent. No stock moves until it is sent.", done: "was approved." },
  { action: "send", label: "Send", icon: Send, main: true, back: "Not yet", text: "The stock leaves the sending warehouse and shows as in transit. This cannot be undone.", done: "is on its way." },
  {
    action: "close",
    label: "Close transfer",
    icon: PackageX,
    back: "Keep it open",
    text: "Everything still on the way is written off as missing. Count what arrived first. This cannot be undone.",
    done: "was closed.",
  },
];

/** The next steps this role can take from the current status. */
export function TransferActions({ id, number, status, role }: { id: string; number: number; status: TransferStatus; role: MemberRole }) {
  const [open, setOpen] = useState<Step | null>(null);
  const code = transferCode(number);
  // An approver rejects a request, so "Cancel" next to "Reject" would only repeat it.
  const steps = STEPS.filter(({ action }) => TRANSFER_ACTIONS[action].from.includes(status) && TRANSFER_ACTIONS[action].allowed(role)).filter(
    ({ action }) => !(action === "cancel" && status === "REQUESTED" && canApproveTransfers(role)),
  );

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {steps.map(({ action, label, icon: Icon, main, back, text, done }) => (
        <div key={action}>
          <Button onPress={() => setOpen(action)} className={main ? compactButtonClass.main : compactButtonClass.plain}>
            <Icon aria-hidden="true" className="size-4" /> {label}
          </Button>
          <StatusDialog
            isOpen={open === action}
            onClose={() => setOpen(null)}
            icon={Icon}
            label={label}
            back={back}
            name={code}
            text={text}
            done={`${code} ${done}`}
            onConfirm={() => changeTransfer(id, { action })}
          />
        </div>
      ))}
    </div>
  );
}
