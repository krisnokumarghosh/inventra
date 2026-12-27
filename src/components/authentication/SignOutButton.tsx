"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { LogOut } from "lucide-react";
import LogoutConfirmModal from "@/components/dashboard/LogoutConfirmModal";
import { authClient } from "@/lib/auth-client";
import { errorToast } from "@/lib/toasts";

export default function SignOutButton({ iconOnly, className = "" }: { iconOnly?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function signOut() {
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        setOpen(false);
        router.push("/login");
        router.refresh();
        return;
      }
    } catch {
      // Falls through to the message below.
    }
    errorToast("We could not log you out. Please try again.");
    setPending(false);
  }

  return (
    <>
      {iconOnly ? (
        <Button
          isIconOnly
          variant="ghost"
          aria-label="Log out"
          onPress={() => setOpen(true)}
          className={`size-9 min-w-0 shrink-0 cursor-pointer rounded-lg bg-transparent text-ink transition-colors duration-300 hover:bg-green-100 data-[hovered=true]:bg-green-100 max-lg:size-11 ${className}`}
        >
          <LogOut aria-hidden="true" className="size-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          onPress={() => setOpen(true)}
          className={`h-11.5 min-w-0 cursor-pointer shape-pill border border-line/60 bg-mist px-6 text-lg font-bold text-ink transition-colors duration-300 hover:bg-line data-[hovered=true]:bg-line ${className}`}
        >
          Log out
        </Button>
      )}
      <LogoutConfirmModal isOpen={open} pending={pending} onOpenChange={setOpen} onConfirm={signOut} />
    </>
  );
}
