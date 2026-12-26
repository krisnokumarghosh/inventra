"use client";

import { Button } from "@heroui/react";
import { Copy } from "lucide-react";
import { INVITE_DAYS } from "@/lib/member";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

/** The link for the invited person. It is shown once, because only a fingerprint of it is kept. */
export default function InviteLink({ token, email }: { token: string; email: string }) {
  const link = `${window.location.origin}/invite/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      successToast("The link was copied.");
    } catch {
      errorToast("Could not copy. Select the link and copy it yourself.");
    }
  }

  return (
    <>
      <p className="mt-2 text-sm text-muted">
        Send this link to {email}. It works for {INVITE_DAYS} days, only for that email, and is not shown again.
      </p>
      <input readOnly value={link} aria-label="Invitation link" onFocus={(event) => event.target.select()} className={`${compactControlClass} mt-3`} />
      <div className="mt-3 flex justify-end">
        <Button onPress={copy} className={compactButtonClass.outline}>
          <Copy aria-hidden="true" className="size-4" /> Copy link
        </Button>
      </div>
    </>
  );
}
