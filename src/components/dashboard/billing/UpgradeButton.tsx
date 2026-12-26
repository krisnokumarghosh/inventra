"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { startCheckout } from "@/lib/actions/billing";
import { compactButtonClass } from "@/lib/styles";
import { errorToast } from "@/lib/toasts";

/** Sends the owner to Stripe's payment page. Card details are typed there, never here. */
export default function UpgradeButton({ plan, label }: { plan: string; label: string }) {
  const [pending, setPending] = useState(false);

  async function upgrade() {
    setPending(true);
    try {
      const result = await startCheckout(plan);
      if (result.success) return window.location.assign(result.url);
      errorToast(result.message);
    } catch {
      errorToast("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <Button isPending={pending} onPress={upgrade} className={`${compactButtonClass.main} w-full`}>
      {pending ? "Opening Stripe…" : label}
    </Button>
  );
}
