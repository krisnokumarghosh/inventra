"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Check, Plus, X } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import QuotationFormModal from "@/components/dashboard/quotations/QuotationFormModal";
import { setQuotationStatus } from "@/lib/actions/quotation";
import { quotationCode } from "@/lib/quotation";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

/** Opens the form to record a quotation. "?new=1" opens it too. */
export function NewQuotation(props: { currency: string; today: string; base: string }) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> New quotation
      </Button>
      <QuotationFormModal {...props} isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

type DecisionProps = { id: string; number: number; supplier: string; status: "OPEN" | "ACCEPTED" | "REJECTED"; acceptable: boolean; expired: boolean };

/** Accept or reject an open quotation. Each one asks first. */
export function QuotationDecision({ id, number, supplier, status, acceptable, expired }: DecisionProps) {
  const [open, setOpen] = useState<"ACCEPTED" | "REJECTED" | null>(null);
  const code = quotationCode(number);
  const close = () => setOpen(null);

  if (status !== "OPEN") return null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {expired && <p className="w-full text-right text-sm text-danger">This quotation has expired, so it cannot be accepted.</p>}
      <Button onPress={() => setOpen("REJECTED")} className={compactButtonClass.plain}>
        <X aria-hidden="true" className="size-4" /> Reject
      </Button>
      <Button isDisabled={!acceptable} onPress={() => setOpen("ACCEPTED")} className={compactButtonClass.main}>
        <Check aria-hidden="true" className="size-4" /> Accept
      </Button>

      <StatusDialog
        isOpen={open === "ACCEPTED"}
        onClose={close}
        icon={Check}
        label="Accept quotation"
        back="Not yet"
        name={code}
        text={`${code} from ${supplier} is marked as accepted. This does not create a purchase order, and the other quotations stay as they are. It cannot be undone.`}
        done={`${code} was accepted.`}
        onConfirm={() => setQuotationStatus(id, "ACCEPTED")}
      />
      <StatusDialog
        isOpen={open === "REJECTED"}
        onClose={close}
        icon={X}
        label="Reject quotation"
        back="Keep it open"
        name={code}
        text="This cannot be undone. The quotation stays in the list as rejected."
        done={`${code} was rejected.`}
        onConfirm={() => setQuotationStatus(id, "REJECTED")}
      />
    </div>
  );
}
