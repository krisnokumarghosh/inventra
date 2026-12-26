"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import AuthField from "@/components/authentication/AuthField";
import SubmitButton from "@/components/authentication/SubmitButton";
import { authClient } from "@/lib/auth-client";
import { errorToast } from "@/lib/toasts";
import {
  PASSWORD_MIN,
  PHONE_LENGTH,
  afterSignIn,
  emailError,
  nameError,
  passwordError,
  phoneError,
  phoneTypingError,
} from "@/lib/validation";

type Errors = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
};

export default function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function focusField(field: keyof Errors) {
    formRef.current
      ?.querySelector<HTMLInputElement>(`[name="${field}"]`)
      ?.focus();
  }

  function clearError(field: keyof Errors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  function fail(message: string) {
    setFormError(message);
    errorToast(message);
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found: Errors = {
      name: nameError(name),
      email: emailError(email),
      phone: phoneError(phone),
      password: passwordError(password),
    };
    setErrors(found);
    const invalid = (["name", "email", "phone", "password"] as const).find(
      (field) => found[field],
    );
    if (invalid) return focusField(invalid);

    setPending(true);
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        // Where the link in the verification email leads.
        callbackURL: afterSignIn(window.location.search),
      });

      if (!error) {
        // Not signed in yet: the link in the email does that.
        setSentTo(email.trim());
      } else if (error.code?.startsWith("USER_ALREADY_EXISTS")) {
        setErrors({ email: "An account with this email already exists." });
        focusField("email");
      } else if (error.status === 429) {
        fail("Too many attempts. Wait a minute, then try again.");
      } else if (error.status === 400 && error.message) {
        fail(error.message);
      } else {
        fail("We could not create your account. Please try again.");
      }
    } catch {
      fail("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  if (sentTo) {
    return (
      <div role="status" className="mt-7 space-y-4">
        <h2 className="type-h4">Check your email</h2>
        <p className="wrap-anywhere">We sent a link to {sentTo}. Open it to verify your address and sign in. It works for one hour.</p>
        <p className="text-white/80">Nothing there? Look in spam, or log in to get a new link. If you already have an account with this address, log in instead.</p>
        <Link href={`/login${window.location.search}`} className="rounded-sm font-bold text-yellow underline underline-offset-4">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className="mt-7 space-y-4"
    >
      <AuthField
        name="name"
        label="Full name"
        type="text"
        autoComplete="name"
        maxLength={100}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          clearError("name");
        }}
        readOnly={pending}
        error={errors.name}
      />

      <AuthField
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        maxLength={254}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          clearError("email");
        }}
        readOnly={pending}
        error={errors.email}
      />

      <AuthField
        name="phone"
        hint={`${PHONE_LENGTH} digits, e.g. 01XXXXXXXXX`}
        label="Phone number"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        optional
        value={phone}
        onChange={(e) => {
          const problem = phoneTypingError(e.target.value);
          if (problem) return setErrors((current) => ({ ...current, phone: problem }));
          setPhone(e.target.value);
          clearError("phone");
        }}
        readOnly={pending}
        error={errors.phone}
      />

      <AuthField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN} characters.`}
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          clearError("password");
        }}
        readOnly={pending}
        error={errors.password}
      />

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
        label="Create account"
        pendingLabel="Creating account…"
      />

      <p>
        Already have an account?{" "}
        <Link
          href="/login"
          className="rounded-sm font-bold text-yellow underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
