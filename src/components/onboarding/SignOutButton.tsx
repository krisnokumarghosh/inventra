"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { authClient } from "@/lib/auth-client";
import { errorToast } from "@/lib/toasts";

export default function SignOutButton() {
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
    <Button variant="ghost" isPending={pending} onPress={signOut} className="h-auto min-w-0 rounded-none bg-transparent p-0 text-base font-medium text-ink underline underline-offset-4">
      {pending ? "Logging out…" : "Log out"}
    </Button>
  );
}
