"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { PackageOpen, Truck } from "lucide-react";
import SerialSendModal from "@/components/dashboard/dispatch/SerialSendModal";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { changeDispatch } from "@/lib/actions/dispatch";
import type { SerialChoice } from "@/lib/dispatch";
import { compactButtonClass } from "@/lib/styles";

/** For a packed dispatch: send it, or take it apart again. */
export default function DispatchActions({ id, code, serials }: { id: string; code: string; serials: SerialChoice[] }) {
  const [open, setOpen] = useState<"send" | "cancel" | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button onPress={() => setOpen("cancel")} className={compactButtonClass.plain}>
        <PackageOpen aria-hidden="true" className="size-4" /> Unpack
      </Button>
      <Button onPress={() => setOpen("send")} className={compactButtonClass.main}>
        <Truck aria-hidden="true" className="size-4" /> Send
      </Button>

      {serials.length > 0 && <SerialSendModal isOpen={open === "send"} onClose={close} id={id} code={code} serials={serials} />}
      <StatusDialog
        isOpen={open === "send" && serials.length === 0}
        onClose={close}
        icon={Truck}
        label="Send"
        back="Not yet"
        name={code}
        text="The stock leaves the warehouse and goes into the stock history. This cannot be undone."
        done={`${code} was sent.`}
        onConfirm={() => changeDispatch(id, "send")}
      />
      <StatusDialog
        isOpen={open === "cancel"}
        onClose={close}
        icon={PackageOpen}
        label="Unpack"
        back="Keep it"
        name={code}
        text="The stock stays held for the order and can be packed again."
        done={`${code} was unpacked.`}
        onConfirm={() => changeDispatch(id, "cancel")}
      />
    </div>
  );
}
