"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Archive, ArchiveRestore, Pencil, Plus } from "lucide-react";
import RowMenu from "@/components/dashboard/list/RowMenu";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import SupplierFormModal from "@/components/dashboard/suppliers/SupplierFormModal";
import { setSupplierStatus } from "@/lib/actions/supplier";
import { compactButtonClass } from "@/lib/styles";
import type { Supplier } from "@/lib/supplier";
import { useAddForm } from "@/lib/use-add-form";

export function AddSupplier() {
  const [open, setOpen] = useAddForm();

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add supplier
      </Button>
      <SupplierFormModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Edit and archive. One small menu in the list, full buttons on the supplier's own page. */
export function SupplierActions({ supplier, withLabels }: { supplier: Supplier; withLabels?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const archived = supplier.status === "ARCHIVED";
  const Icon = archived ? ArchiveRestore : Archive;
  const label = archived ? "Restore" : "Archive";

  return (
    <div className="flex justify-end gap-2">
      {withLabels ? (
        <>
          <Button onPress={() => setOpen("archive")} className={compactButtonClass.outline}>
            <Icon aria-hidden="true" className="size-4" /> {label}
          </Button>
          <Button onPress={() => setOpen("edit")} className={compactButtonClass.main}>
            <Pencil aria-hidden="true" className="size-4" /> Edit
          </Button>
        </>
      ) : (
        <RowMenu
          name={supplier.name}
          items={[
            { id: "edit", label: "Edit", icon: Pencil },
            { id: "archive", label, icon: Icon },
          ]}
          onAction={setOpen}
        />
      )}
      <SupplierFormModal isOpen={open === "edit"} onClose={() => setOpen(null)} supplier={supplier} />
      <StatusDialog
        isOpen={open === "archive"}
        onClose={() => setOpen(null)}
        icon={Icon}
        label={label}
        name={supplier.name}
        text={archived ? "It goes back to your active suppliers." : "It leaves your active suppliers, but nothing is deleted. You can restore it any time."}
        done={`${supplier.name} was ${archived ? "restored" : "archived"}.`}
        onConfirm={() => setSupplierStatus(supplier.id, archived ? "ACTIVE" : "ARCHIVED")}
      />
    </div>
  );
}
