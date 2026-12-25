"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import LogoutConfirmModal from "@/components/dashboard/LogoutConfirmModal";
import { authClient } from "@/lib/auth-client";
import { errorToast } from "@/lib/toasts";

export default function SignOutButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function signOut() {
    setPending(true);
    try {
      const { error } = await authClient.signOut();
      if (!error) return router.push("/login");
    } catch {
      // Falls through to the message below.
    }
    errorToast("We could not log you out. Please try again.");
    setPending(false);
  }

  return (
    <>
      <Button variant="ghost" onPress={() => setOpen(true)} className={`h-11.5 min-w-0 cursor-pointer shape-pill bg-mist px-6 text-lg font-bold text-ink transition-colors duration-300 hover:bg-line data-[hovered=true]:bg-line ${className}`}>
        Log out
      </Button>
      <LogoutConfirmModal isOpen={open} pending={pending} onOpenChange={setOpen} onConfirm={signOut} />
    </>
  );
}
