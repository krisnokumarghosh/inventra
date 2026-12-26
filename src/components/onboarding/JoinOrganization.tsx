"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PillContent, pillClass } from "@/components/ui/Pill";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { askToJoin, withdrawJoinRequest } from "@/lib/actions/member";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { firstInvalid } from "@/lib/focus";
import { JOIN_ROLES, joinErrors, type JoinErrors, type MyJoinRequest } from "@/lib/member";
import { compactControlClass } from "@/lib/styles";

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";

/** The request form, or where the request already sent stands. */
export default function JoinOrganization({ request }: { request: MyJoinRequest }) {
  const [organizationId, setOrganizationId] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<JoinErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(found: JoinErrors) {
    setErrors(found);
    requestAnimationFrame(() => firstInvalid(formRef.current)?.focus());
  }

  async function run(action: () => ReturnType<typeof askToJoin>) {
    setPending(true);
    setFormError("");
    try {
      const result = await action();
      if (!result.success) {
        showErrors(result.errors ?? {});
        setFormError(result.message);
      }
    } catch {
      setFormError(UNREACHABLE);
    }
    setPending(false);
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const input = { organizationId: organizationId.trim(), role };
    const found = joinErrors(input);
    showErrors(found);
    if (Object.keys(found).length === 0) run(() => askToJoin(input.organizationId, role));
  }

  const alert = (
    <p role="alert" className="text-danger not-empty:mt-4">
      {formError}
    </p>
  );

  if (request && !request.rejected) {
    return (
      <section className="mt-4 rounded-2xl bg-sand p-8 max-md:p-5">
        <h2 className="type-h4 wrap-anywhere">Waiting for {request.organization}</h2>
        <p className="mt-3">You asked to join as {ROLE_LABELS[request.role]}. We email you when an admin approves it.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {/* The page sends members to their dashboard, so reloading it is the check. */}
          <button type="button" onClick={() => router.refresh()} className={pillClass("dark")}>
            <PillContent tone="dark">Check again</PillContent>
          </button>
          <button type="button" disabled={pending} onClick={() => run(withdrawJoinRequest)} className={pillClass("white")}>
            <PillContent tone="white" pending={pending}>
              Withdraw request
            </PillContent>
          </button>
        </div>
        {alert}
      </section>
    );
  }

  return (
    <section className="mt-4 rounded-2xl bg-sand p-8 max-md:p-5">
      <h2 className="type-h4">Ask to join</h2>
      {request?.rejected && <p className="mt-3 font-bold text-danger">Your request to join {request.organization} was not approved. You can ask again.</p>}
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-5 grid max-w-lg gap-4">
        <Field name="organizationId" label="Organization ID" hint="An owner or admin finds it in Settings." error={errors.organizationId}>
          <input
            id="organizationId"
            value={organizationId}
            autoComplete="off"
            maxLength={40}
            onChange={(event) => {
              setOrganizationId(event.target.value);
              setErrors((current) => ({ ...current, organizationId: undefined }));
            }}
            aria-invalid={Boolean(errors.organizationId)}
            aria-describedby={messageId("organizationId")}
            className={compactControlClass}
          />
        </Field>
        <Field name="joinRole" label="Role" error={errors.role}>
          <Dropdown
            name="joinRole"
            label="Role"
            value={role}
            placeholder="Choose a role"
            options={JOIN_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }))}
            onChange={(value) => {
              setRole(value);
              setErrors((current) => ({ ...current, role: undefined }));
            }}
            invalid={Boolean(errors.role)}
          />
        </Field>
        <button type="submit" disabled={pending} className={`${pillClass("dark")} justify-self-start`}>
          <PillContent tone="dark" pending={pending}>
            Send request
          </PillContent>
        </button>
      </form>
      {alert}
    </section>
  );
}
