"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthField from "@/components/authentication/AuthField";
import SubmitButton from "@/components/authentication/SubmitButton";
import { authClient } from "@/lib/auth-client";
import { errorToast, successToast } from "@/lib/toasts";
import { afterSignIn, emailError } from "@/lib/validation";

type Errors = { email?: string; password?: string };

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  function fail(message: string) {
    setFormError(message);
    errorToast(message);
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    // Only checks that a password was typed: length rules belong to sign-up.
    const found: Errors = {
      email: emailError(email),
      password: password ? undefined : "Enter your password.",
    };
    setErrors(found);
    const invalid = found.email
      ? "email"
      : found.password
        ? "password"
        : undefined;
    if (invalid) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`[name="${invalid}"]`)
        ?.focus();
      return;
    }

    setPending(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: afterSignIn(window.location.search),
      });

      if (!error) {
        successToast("You are now signed in.");
        router.push(afterSignIn(window.location.search));
        return; // stay pending until the next page replaces the form
      } else if (error.code === "EMAIL_NOT_VERIFIED") {
        fail("Verify your email first. We sent you a new link.");
      } else if (error.code === "ACCOUNT_DISABLED") {
        fail("This account has been disabled. Contact Inventra support.");
      } else if (error.status === 401) {
        fail("Incorrect email or password.");
      } else if (error.status === 429) {
        fail("Too many attempts. Wait a minute, then try again.");
      } else {
        fail("We could not sign you in. Please try again.");
      }
    } catch {
      fail("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="mt-7 space-y-4"
    >
      <AuthField
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        maxLength={254}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setErrors((current) => ({ ...current, email: undefined }));
          setFormError("");
        }}
        readOnly={pending}
        error={errors.email}
      />
      <AuthField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setErrors((current) => ({ ...current, password: undefined }));
          setFormError("");
        }}
        readOnly={pending}
        error={errors.password}
      />

      <p className="text-right">
        <Link
          href="/forgot-password"
          className="rounded-sm font-bold text-yellow underline underline-offset-4"
        >
          Forgot password?
        </Link>
      </p>

      {formError && (
        <p
          role="alert"
          className="rounded-xl bg-danger-100 px-4 py-2.5 text-danger"
        >
          {formError}
        </p>
      )}

      <SubmitButton
        className="mt-2 h-11! text-base!"
        pending={pending}
        label="Log in"
        pendingLabel="Logging in…"
      />

      <p>
        New to Inventra?{" "}
        <Link
          href="/register"
          className="rounded-sm font-bold text-yellow underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
