"use client";

import { useState } from "react";
import Link from "next/link";
import AuthField from "@/components/authentication/AuthField";
import SubmitButton from "@/components/authentication/SubmitButton";
import { getDemoResetLink } from "@/lib/actions/demo-reset";
import { authClient } from "@/lib/auth-client";
import { emailError } from "@/lib/validation";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const problem = emailError(email);
    setError(problem);
    if (problem) return;

    setPending(true);
    try {
      const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reset-password" });
      if (result.error) {
        setError("We could not send the link. Please try again.");
      } else {
        const link = await getDemoResetLink(email);
        if (link) {
          window.location.assign(link);
          return;
        }
        setSent(true);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-4">
      {sent ? (
        <p role="status">If an account uses that email, a reset link is on its way.</p>
      ) : (
        <>
          <AuthField name="email" label="Email address" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={pending} error={error} />
          <SubmitButton className="mt-2 h-11! text-base!" pending={pending} label="Send reset link" pendingLabel="Sending…" />
        </>
      )}
      <p>
        <Link href="/login" className="rounded-sm font-bold text-yellow underline underline-offset-4">Back to log in</Link>
      </p>
    </form>
  );
}