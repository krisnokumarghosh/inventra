"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@heroui/react";
import { Ban, PackageX, Pencil, Plus, Send } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import PurchaseOrderFormModal from "@/components/dashboard/purchase-orders/PurchaseOrderFormModal";
import { setPurchaseOrderStatus } from "@/lib/actions/purchase-order";
import { NEXT_STATUS, orderCode, type PurchaseOrderDetails } from "@/lib/purchase-order";
import { compactButtonClass } from "@/lib/styles";
import { useAddForm } from "@/lib/use-add-form";

type Shared = { currency: string; today: string; base: string };

/** "?new=1" opens the form, "?new=<supplier id>" also picks the supplier. */
export function NewPurchaseOrder(props: Shared) {
  const [open, setOpen] = useAddForm();
  const supplierId = useSearchParams().get("new") ?? undefined;

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> New order
      </Button>
      <PurchaseOrderFormModal {...props} isOpen={open} onClose={() => setOpen(false)} supplierId={supplierId} />
    </>
  );
}

/** Edit, place or cancel, as far as the order's status allows. */
export function PurchaseOrderActions({ details, ...props }: Shared & { details: PurchaseOrderDetails }) {
  const [open, setOpen] = useState<"edit" | "ORDERED" | "CANCELLED" | "RECEIVED" | null>(null);
  const { id, number, status, supplier } = details.order;
  const next = NEXT_STATUS[status];
  const code = orderCode(number);
  const close = () => setOpen(null);

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {next.includes("CANCELLED") && (
        <Button onPress={() => setOpen("CANCELLED")} className={compactButtonClass.plain}>
          <Ban aria-hidden="true" className="size-4" /> Cancel order
        </Button>
      )}
      {status === "DRAFT" && (
        <Button onPress={() => setOpen("edit")} className={compactButtonClass.outline}>
          <Pencil aria-hidden="true" className="size-4" /> Edit
        </Button>
      )}
      {next.includes("ORDERED") && (
        <Button onPress={() => setOpen("ORDERED")} className={compactButtonClass.main}>
          <Send aria-hidden="true" className="size-4" /> Mark as ordered
        </Button>
      )}

      {next.includes("RECEIVED") && (
        <Button onPress={() => setOpen("RECEIVED")} className={compactButtonClass.plain}>
          <PackageX aria-hidden="true" className="size-4" /> Close order
        </Button>
      )}

      {status === "DRAFT" && <PurchaseOrderFormModal {...props} isOpen={open === "edit"} onClose={close} order={details} />}
      <StatusDialog
        isOpen={open === "ORDERED"}
        onClose={close}
        icon={Send}
        label="Mark as ordered"
        back="Not yet"
        name={code}
        text={`Do this once ${supplier.name} has the order. Nothing is sent to them from here, and the order can no longer be edited.`}
        done={`${code} is marked as ordered.`}
        onConfirm={() => setPurchaseOrderStatus(id, "ORDERED")}
      />
      <StatusDialog
        isOpen={open === "CANCELLED"}
        onClose={close}
        icon={Ban}
        label="Cancel order"
        back="Keep it"
        name={code}
        text="This cannot be undone. The order stays in the list as cancelled."
        done={`${code} was cancelled.`}
        onConfirm={() => setPurchaseOrderStatus(id, "CANCELLED")}
      />
      <StatusDialog
        isOpen={open === "RECEIVED"}
        onClose={close}
        icon={PackageX}
        label="Close order"
        back="Keep it open"
        name={code}
        text="Use this when the rest is not coming. What arrived stays in stock, nothing more can be received, and it cannot be undone."
        done={`${code} was closed.`}
        onConfirm={() => setPurchaseOrderStatus(id, "RECEIVED")}
      />
    </div>
  );
}
