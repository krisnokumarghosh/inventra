"use client";

import { useState } from "react";
import { AlertDialog, Button } from "@heroui/react";
import { Ban, Check, Plus, X } from "lucide-react";
import RequisitionFormModal from "@/components/dashboard/requisitions/RequisitionFormModal";
import { decideRequest } from "@/lib/actions/purchase-request";
import { MAX_REQUEST_NOTE, requestCode, type Decision, type RequestDetails } from "@/lib/purchase-request";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";
import { useAddForm } from "@/lib/use-add-form";

/** Opens the form. "?new=1" opens it too, from quick add. */
export function NewRequisition({ base }: { base: string }) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> New request
      </Button>
      <RequisitionFormModal isOpen={open} onClose={() => setOpen(false)} base={base} />
    </>
  );
}

const DIALOG = {
  approve: { label: "Approve", icon: Check, back: "Not yet", text: "The products can then be ordered from a supplier.", done: "approved", reason: "Note for the requester (optional)" },
  reject: { label: "Reject", icon: X, back: "Keep it", text: "The request is closed and cannot be approved later.", done: "rejected", reason: "Reason (optional)" },
  cancel: { label: "Cancel request", icon: Ban, back: "Keep it", text: "This cannot be undone. The request stays in the list as cancelled.", done: "cancelled", reason: "" },
} as const;

/** Approve, reject or cancel while the request is pending. The server checks every change again. */
export function RequisitionActions({ details }: { details: RequestDetails }) {
  const [open, setOpen] = useState<Decision | null>(null);
  const { can, request, items } = details;
  const code = requestCode(request.number);

  if (!can.approve && !can.reject && !can.cancel) return null;

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {can.cancel && (
        <Button onPress={() => setOpen("cancel")} className={compactButtonClass.plain}>
          <Ban aria-hidden="true" className="size-4" /> Cancel request
        </Button>
      )}
      {can.reject && (
        <Button onPress={() => setOpen("reject")} className={compactButtonClass.outline}>
          <X aria-hidden="true" className="size-4" /> Reject
        </Button>
      )}
      {can.approve && (
        <Button onPress={() => setOpen("approve")} className={compactButtonClass.main}>
          <Check aria-hidden="true" className="size-4" /> Approve
        </Button>
      )}

      {open && (
        <DecisionDialog
          key={open}
          decision={open}
          id={request.id}
          name={code}
          itemCount={items.length}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function DecisionDialog({ decision, id, name, itemCount, onClose }: { decision: Decision; id: string; name: string; itemCount: number; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const copy = DIALOG[decision];
  const Icon = copy.icon;
  const withReason = copy.reason !== "";

  async function confirm() {
    setPending(true);
    try {
      const result = await decideRequest(id, decision, withReason ? reason.trim() : undefined);
      if (result.success) {
        successToast(`${name} was ${copy.done}.`);
        onClose();
      } else errorToast(result.message);
    } catch {
      errorToast("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <AlertDialog.Backdrop isOpen onOpenChange={(next) => !next && onClose()} isDismissable={!pending} isKeyboardDismissDisabled={pending} className="bg-forest/65 backdrop-blur-[2px]">
      <AlertDialog.Container placement="center">
        <AlertDialog.Dialog className="w-full max-w-sm rounded-2xl! border border-line bg-surface-raised p-6 text-center font-medium text-ink shadow-xl">
          <span aria-hidden="true" className="mx-auto grid size-11 place-items-center rounded-xl bg-yellow text-on-accent">
            <Icon className="size-5" />
          </span>
          <AlertDialog.Heading className="type-large mt-4 font-bold text-ink">
            {copy.label} {name}?
          </AlertDialog.Heading>
          <p className="mt-2 text-sm text-balance text-muted">
            {decision === "cancel" ? copy.text : `${itemCount} ${itemCount === 1 ? "product" : "products"}. ${copy.text}`}
          </p>
          {withReason && (
            <div className="mt-4 text-left">
              <label htmlFor="decision-reason" className="text-sm font-bold">
                {copy.reason}
              </label>
              <textarea
                id="decision-reason"
                rows={2}
                maxLength={MAX_REQUEST_NOTE}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                disabled={pending}
                className={`${compactControlClass} mt-1.5 h-auto py-2`}
              />
            </div>
          )}
          <div className="mt-5 flex gap-2">
            <Button isDisabled={pending} onPress={onClose} className={`${compactButtonClass.plain} flex-1`}>
              {copy.back}
            </Button>
            <Button isPending={pending} onPress={confirm} className={`${compactButtonClass.main} flex-1`}>
              {pending ? "Saving…" : copy.label}
            </Button>
          </div>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
