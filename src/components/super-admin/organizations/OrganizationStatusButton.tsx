"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, RotateCcw } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import type { OrganizationStatus } from "@/generated/prisma/enums";
import { setOrganizationStatus } from "@/lib/actions/super-admin";
import { compactButtonClass } from "@/lib/styles";

/** Suspend or Reactivate, behind a confirmation. */
export default function OrganizationStatusButton({ id, name, status }: { id: string; name: string; status: OrganizationStatus }) {
  const [open, setOpen] = useState(false);
  const suspended = status === "SUSPENDED";
  const Icon = suspended ? RotateCcw : Ban;
  const label = suspended ? "Reactivate" : "Suspend";

  return (
    <>
      <Button onPress={() => setOpen(true)} className={suspended ? compactButtonClass.main : compactButtonClass.outline}>
        <Icon aria-hidden="true" className="size-4" /> {label}
      </Button>
      <StatusDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={Icon}
        label={label}
        name={name}
        text={suspended ? "Its members can use Inventra again." : "Its members lose access until you reactivate it. Nothing is deleted."}
        done={`${name} was ${suspended ? "reactivated" : "suspended"}.`}
        onConfirm={() => setOrganizationStatus(id, suspended ? "ACTIVE" : "SUSPENDED")}
      />
    </>
  );
}
