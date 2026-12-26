"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, Check, Lock, Pencil, Plus } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import SalesOrderFormModal from "@/components/dashboard/sales-orders/SalesOrderFormModal";
import { changeSalesOrder } from "@/lib/actions/sales-order";
import { salesCode, type SalesOrderDetails } from "@/lib/sales-order";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

type Shared = { currency: string; today: string; base: string };

/** Opens with "?new=1" in the address too. */
export function NewSalesOrder(props: Shared) {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> New order
      </Button>
      <SalesOrderFormModal {...props} isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Edit, confirm, hold more or cancel, as far as the order allows. */
export function SalesOrderActions({ details, ...props }: Shared & { details: SalesOrderDetails }) {
  const [open, setOpen] = useState<"edit" | "confirm" | "cancel" | "reserve" | null>(null);
  const { id, number, status } = details.order;
  const code = salesCode(number);
  const close = () => setOpen(null);
  const short = details.items.some((item) => Number(item.backorder) > 0);

  if (status === "CANCELLED" || status === "SENT") return null;
  const cancelLabel = status === "PARTIALLY_SENT" ? "Cancel the rest" : "Cancel order";

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button onPress={() => setOpen("cancel")} className={compactButtonClass.plain}>
        <Ban aria-hidden="true" className="size-4" /> {cancelLabel}
      </Button>
      {status === "DRAFT" && (
        <>
          <Button onPress={() => setOpen("edit")} className={compactButtonClass.plain}>
            <Pencil aria-hidden="true" className="size-4" /> Edit
          </Button>
          <Button onPress={() => setOpen("confirm")} className={compactButtonClass.main}>
            <Check aria-hidden="true" className="size-4" /> Confirm
          </Button>
        </>
      )}
      {short && (
        <Button onPress={() => setOpen("reserve")} className={compactButtonClass.main}>
          <Lock aria-hidden="true" className="size-4" /> Reserve more
        </Button>
      )}

      {status === "DRAFT" && <SalesOrderFormModal {...props} isOpen={open === "edit"} onClose={close} order={details} />}
      <StatusDialog
        isOpen={open === "confirm"}
        onClose={close}
        icon={Check}
        label="Confirm"
        back="Not yet"
        name={code}
        text="The stock is held for this order. What is not there becomes a backorder. It can no longer be edited."
        done={`${code} was confirmed.`}
        onConfirm={() => changeSalesOrder(id, "confirm")}
      />
      <StatusDialog
        isOpen={open === "reserve"}
        onClose={close}
        icon={Lock}
        label="Reserve more"
        back="Not now"
        name={`for ${code}`}
        text="Holds as much of the backorder as the warehouse has now."
        done={`More stock is held for ${code}.`}
        onConfirm={() => changeSalesOrder(id, "reserve")}
      />
      <StatusDialog
        isOpen={open === "cancel"}
        onClose={close}
        icon={Ban}
        label={cancelLabel}
        back="Keep it"
        name={code}
        text="Any stock held or packed for it is released. What was already sent stays sent. This cannot be undone."
        done={`${code} was cancelled.`}
        onConfirm={() => changeSalesOrder(id, "cancel")}
      />
    </div>
  );
}
