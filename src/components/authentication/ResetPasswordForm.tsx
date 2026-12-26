"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/authentication/AuthField";
import SubmitButton from "@/components/authentication/SubmitButton";
import { authClient } from "@/lib/auth-client";
import { successToast } from "@/lib/toasts";
import { passwordError } from "@/lib/validation";

export default function ResetPasswordForm({ token }: { token?: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token) return;
    const found = { password: passwordError(password), confirm: password === confirm ? undefined : "The passwords do not match." };
    setErrors(found);
    setFormError("");
    if (found.password || found.confirm) return;

    setPending(true);
    try {
      const { error } = await authClient.resetPassword({ newPassword: password, token });
      if (!error) {
        successToast("Your password was changed. Log in with the new one.");
        router.push("/login");
        return;
      }
      setFormError("We could not change your password. The link may have expired.");
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  const askAgain = (
    <Link href="/forgot-password" className="rounded-sm font-bold text-yellow underline underline-offset-4">Ask for a new link</Link>
  );

  if (!token) return <p className="mt-7">This link is invalid or has expired. {askAgain}</p>;

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-4">
      <AuthField name="password" label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} readOnly={pending} error={errors.password} />
      <AuthField name="confirm" label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} readOnly={pending} error={errors.confirm} />
      {formError && (
        <p role="alert" className="rounded-xl bg-danger-100 px-4 py-2.5 text-danger">
          {formError} {askAgain}
        </p>
      )}
      <SubmitButton className="mt-2 h-11! text-base!" pending={pending} label="Change password" pendingLabel="Saving…" />
    </form>
  );
}