"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Archive, ArchiveRestore, Pencil, Plus } from "lucide-react";
import RowMenu from "@/components/dashboard/list/RowMenu";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import WarehouseFormModal from "@/components/dashboard/warehouses/WarehouseFormModal";
import { setWarehouseStatus } from "@/lib/actions/warehouse";
import { compactButtonClass } from "@/lib/styles";
import { errorToast } from "@/lib/toasts";
import type { Warehouse } from "@/lib/warehouse";

/** With a full plan the button explains the limit instead of opening the form. */
export function AddWarehouse({ limitText }: { limitText?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onPress={() => (limitText ? errorToast(limitText) : setOpen(true))} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Add warehouse
      </Button>
      <WarehouseFormModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function WarehouseActions({ warehouse }: { warehouse: Warehouse }) {
  const [open, setOpen] = useState<string | null>(null);
  const archived = warehouse.status === "ARCHIVED";
  const Icon = archived ? ArchiveRestore : Archive;
  const label = archived ? "Restore" : "Archive";

  return (
    <>
      <RowMenu
        name={warehouse.name}
        items={[
          { id: "edit", label: "Edit", icon: Pencil },
          { id: "archive", label, icon: Icon },
        ]}
        onAction={setOpen}
      />
      <WarehouseFormModal isOpen={open === "edit"} onClose={() => setOpen(null)} warehouse={warehouse} />
      <StatusDialog
        isOpen={open === "archive"}
        onClose={() => setOpen(null)}
        icon={Icon}
        label={label}
        name={warehouse.name}
        text={archived ? "You can keep stock in it again." : "No new stock can go in. Only an empty warehouse can be archived, and you can restore it later."}
        done={`${warehouse.name} was ${archived ? "restored" : "archived"}.`}
        onConfirm={() => setWarehouseStatus(warehouse.id, archived ? "ACTIVE" : "ARCHIVED")}
      />
    </>
  );
}
