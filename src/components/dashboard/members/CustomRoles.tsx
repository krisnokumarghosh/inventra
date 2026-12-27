"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { Dialog } from "@/components/dashboard/members/MemberActions";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import type { MemberRole } from "@/generated/prisma/enums";
import { deleteCustomRole, saveCustomRole } from "@/lib/actions/custom-role";
import { ALWAYS_SHOWN } from "@/lib/custom-role";
import { ROLE_LABELS, findMenuItem, menuFor } from "@/lib/dashboard-menu";
import { firstInvalid } from "@/lib/focus";
import { CUSTOM_ROLE_PLAN_MESSAGE, MAX_ROLE_NAME, customRoleErrors, rolesFor, type CustomRoleErrors, type CustomRoleRow } from "@/lib/member";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

const rowButton = "size-9 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:bg-mist hover:text-ink data-[hovered=true]:bg-mist max-md:size-11";

const limitsOf = ({ hiddenSections, readOnly }: CustomRoleRow) =>
  [readOnly && "view only", hiddenSections.length > 0 && `hidden: ${hiddenSections.map((slug) => findMenuItem(slug)?.label ?? slug).join(", ")}`].filter(Boolean).join(" · ") || "no limits yet";

/** The organization's own roles: a built-in role with some of it taken away. `allowed` follows the plan. */
export default function CustomRoles({ actor, roles, allowed }: { actor: MemberRole; roles: CustomRoleRow[]; allowed: boolean }) {
  // null is closed, "new" is the empty form.
  const [editing, setEditing] = useState<CustomRoleRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<CustomRoleRow | null>(null);

  return (
    <section className="mt-6 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Custom roles ({roles.length})</h2>
        {allowed && (
          <Button onPress={() => setEditing("new")} className={compactButtonClass.outline}>
            <Plus aria-hidden="true" className="size-4" /> New role
          </Button>
        )}
      </div>
      <p className="mt-1 text-muted">
        {allowed
          ? "Start from a built-in role, then hide sections or make it view only. Give it to someone with the pencil beside their name."
          : `${CUSTOM_ROLE_PLAN_MESSAGE} Roles you already made keep working.`}
      </p>

      {roles.length > 0 && (
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {roles.map((role) => (
            <li key={role.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">{role.name}</p>
                <p className="text-muted">
                  {ROLE_LABELS[role.baseRole]} · {limitsOf(role)} · {role.members} {role.members === 1 ? "member" : "members"}
                </p>
              </div>
              {role.canManage && (
                <div className="flex gap-1">
                  {allowed && (
                    <Button isIconOnly aria-label={`Edit the role ${role.name}`} onPress={() => setEditing(role)} className={rowButton}>
                      <Pencil aria-hidden="true" className="size-4" />
                    </Button>
                  )}
                  <Button isIconOnly aria-label={`Delete the role ${role.name}`} onPress={() => setDeleting(role)} className={rowButton}>
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog isOpen={editing !== null} onClose={() => setEditing(null)}>
        {editing && <RoleEditor actor={actor} role={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      </Dialog>
      <StatusDialog
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        icon={Trash2}
        label="Delete"
        name={deleting?.name ?? ""}
        text={deleting?.members ? "Members still have this role. Give them another role first." : "This cannot be undone."}
        done="The role was deleted."
        onConfirm={() => deleteCustomRole(deleting?.id ?? "")}
      />
    </section>
  );
}

function RoleEditor({ actor, role, onClose }: { actor: MemberRole; role: CustomRoleRow | null; onClose: () => void }) {
  const [name, setName] = useState(role?.name ?? "");
  const [baseRole, setBaseRole] = useState<string>(role?.baseRole ?? "");
  const [hidden, setHidden] = useState(role?.hiddenSections ?? []);
  const [readOnly, setReadOnly] = useState(role?.readOnly ?? false);
  const [errors, setErrors] = useState<CustomRoleErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const sections = menuFor(baseRole as MemberRole, ALWAYS_SHOWN).flatMap(({ items }) => items);

  function showErrors(found: CustomRoleErrors) {
    setErrors(found);
    requestAnimationFrame(() => firstInvalid(formRef.current)?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const input = { name: name.trim(), baseRole, hiddenSections: hidden, readOnly };
    const found = customRoleErrors(input, actor);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      const result = await saveCustomRole(role?.id ?? null, input);
      if (result.success) {
        successToast("The role was saved.");
        return onClose();
      }
      showErrors(result.errors ?? {});
      setFormError(result.message);
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
      <Modal.Heading className="type-large font-bold text-ink">{role ? `Edit ${role.name}` : "New role"}</Modal.Heading>
      <Field compact name="roleName" label="Name" error={errors.name}>
        <input
          id="roleName"
          maxLength={MAX_ROLE_NAME}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors({ ...errors, name: undefined });
          }}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={messageId("roleName")}
          className={compactControlClass}
        />
      </Field>
      <Field compact name="baseRole" label="Starts from" error={errors.baseRole}>
        <Dropdown
          compact
          name="baseRole"
          label="Starts from"
          value={baseRole}
          placeholder="Choose a role"
          options={rolesFor(actor).map((value) => ({ value, label: ROLE_LABELS[value] }))}
          onChange={(value) => {
            setBaseRole(value);
            setErrors({ ...errors, baseRole: undefined });
          }}
          invalid={Boolean(errors.baseRole)}
        />
      </Field>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={readOnly} onChange={(event) => setReadOnly(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-green" />
        <span>View only: they can look, but not change anything.</span>
      </label>
      {sections.length > 0 && (
        <fieldset>
          <legend className="font-bold">Hide these sections</legend>
          <p className="text-muted">Stock always stays, because the home page shows it. Reports and product history can still show figures from a hidden section.</p>
          <div className="mt-2 grid grid-cols-2 gap-2 max-sm:grid-cols-1">
            {sections.map(({ slug, label }) => (
              <label key={slug} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={hidden.includes(slug)}
                  onChange={(event) => setHidden(event.target.checked ? [...hidden, slug] : hidden.filter((other) => other !== slug))}
                  className="size-4 shrink-0 accent-green"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {formError && (
        <p role="alert" className="rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
          Cancel
        </Button>
        <Button type="submit" isPending={pending} className={compactButtonClass.main}>
          {pending ? "Saving…" : "Save role"}
        </Button>
      </div>
    </form>
  );
}
