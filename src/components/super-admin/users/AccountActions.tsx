"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Ban, LogOut, RotateCcw } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { changeAccount, type AccountAction } from "@/lib/actions/super-admin";
import { compactButtonClass } from "@/lib/styles";

const ACTIONS = {
  signOut: { label: "Sign out", icon: LogOut, text: "Every device is signed out. They can sign in again.", done: "Signed out everywhere." },
  disable: { label: "Disable", icon: Ban, text: "They are signed out and cannot sign in until you enable the account. Nothing is deleted.", done: "The account was disabled." },
  enable: { label: "Enable", icon: RotateCcw, text: "They can sign in again.", done: "The account was enabled." },
};

export default function AccountActions({ id, name, disabled }: { id: string; name: string; disabled: boolean }) {
  const [asked, setAsked] = useState<AccountAction>();
  const actions: AccountAction[] = ["signOut", disabled ? "enable" : "disable"];
  const dialog = ACTIONS[asked ?? "signOut"];

  return (
    <div className="flex gap-2">
      {actions.map((action) => {
        const { label, icon: Icon } = ACTIONS[action];
        return (
          <Button key={action} onPress={() => setAsked(action)} className={compactButtonClass.outline}>
            <Icon aria-hidden="true" className="size-4" /> {label}
          </Button>
        );
      })}
      <StatusDialog
        isOpen={asked !== undefined}
        onClose={() => setAsked(undefined)}
        icon={dialog.icon}
        label={dialog.label}
        name={name}
        text={dialog.text}
        done={dialog.done}
        onConfirm={() => changeAccount(id, asked!)}
      />
    </div>
  );
}
