"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PillContent, pillClass } from "@/components/ui/Pill";
import { acceptInvite } from "@/lib/actions/member";

export default function AcceptInvite({ token }: { token: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function accept() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await acceptInvite(token);
      if (result.success) return router.push("/dashboard");
      setError(result.message);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={accept} className={pillClass("dark")}>
        <PillContent tone="dark" pending={pending}>
          Accept invitation
        </PillContent>
      </button>
      <p role="alert" className="text-danger not-empty:mt-4">
        {error}
      </p>
    </>
  );
}
