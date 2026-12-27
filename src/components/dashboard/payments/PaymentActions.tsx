"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, Plus } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import PaymentFormModal from "@/components/dashboard/payments/PaymentFormModal";
import { voidPayment } from "@/lib/actions/payment";
import { formatMoney } from "@/lib/product";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

/** "Record payment". "?new=1" in the address opens the form too. */
export function NewPayment({ currency, today, dateFormat }: { currency: string; today: string; dateFormat: string }) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Record payment
      </Button>
      <PaymentFormModal currency={currency} today={today} dateFormat={dateFormat} isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Voids a payment after a confirmation. Voiding keeps the record; nothing is deleted. */
export function VoidPayment({ id, supplier, amount, currency }: { id: string; supplier: string; amount: string; currency: string }) {
  const [open, setOpen] = useState(false);
  const money = formatMoney(amount, currency);

  return (
    <>
      <Button onPress={() => setOpen(true)} aria-label={`Void payment of ${money} to ${supplier}`} className={compactButtonClass.plain}>
        <Ban aria-hidden="true" className="size-4" /> Void
      </Button>
      <StatusDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={Ban}
        label="Void payment"
        back="Keep it"
        name={`of ${money} to ${supplier}`}
        text="Use this when a payment was recorded by mistake. It stays in the history, marked as voided, and no longer counts as paid. This cannot be undone."
        done="The payment was voided."
        onConfirm={() => voidPayment(id)}
      />
    </>
  );
}
