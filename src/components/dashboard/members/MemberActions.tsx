"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Ban, Check, Link2, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import InviteLink from "@/components/dashboard/members/InviteLink";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { changeInvitation, changeMember, decideJoinRequest, inviteMember } from "@/lib/actions/member";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import { firstInvalid } from "@/lib/focus";
import { inviteErrors, rolesFor, type MemberList } from "@/lib/member";
import type { MemberRole } from "@/generated/prisma/enums";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const rowButton = "size-9 min-w-0 cursor-pointer rounded-lg bg-transparent text-muted hover:bg-mist hover:text-ink data-[hovered=true]:bg-mist max-md:size-11";
const roleOptions = (actor: MemberRole) => rolesFor(actor).map((role) => ({ value: role, label: ROLE_LABELS[role] }));

export function Dialog({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-md rounded-2xl! border border-line bg-surface-raised p-6 font-medium text-ink shadow-xl">{children}</Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

export function InviteButton({ actor }: { actor: MemberRole }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setOpen(true)} className={compactButtonClass.main}>
        <Plus aria-hidden="true" className="size-4" /> Invite
      </Button>
      <Dialog isOpen={open} onClose={() => setOpen(false)}>
        <InviteForm actor={actor} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function InviteForm({ actor, onClose }: { actor: MemberRole; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<{ email?: string; role?: string }>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(found: typeof errors) {
    setErrors(found);
    requestAnimationFrame(() => firstInvalid(formRef.current)?.focus());
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const found = inviteErrors(email.trim(), role, actor);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      const result = await inviteMember(email.trim(), role);
      if (result.success && result.token) setToken(result.token);
      else if (!result.success) {
        showErrors(result.errors ?? {});
        setFormError(result.message);
      }
    } catch {
      setFormError(UNREACHABLE);
    }
    setPending(false);
  }

  if (token) {
    return (
      <>
        <Modal.Heading className="type-large font-bold text-ink">Invitation ready</Modal.Heading>
        <InviteLink token={token} email={email.trim()} />
        <Button onPress={onClose} className={`${compactButtonClass.main} mt-5 w-full`}>
          Done
        </Button>
      </>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
      <Modal.Heading className="type-large font-bold text-ink">Invite someone</Modal.Heading>
      <Field compact name="inviteEmail" label="Email" error={errors.email}>
        <input
          id="inviteEmail"
          type="email"
          autoComplete="off"
          maxLength={254}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors({ ...errors, email: undefined });
          }}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={messageId("inviteEmail")}
          className={compactControlClass}
        />
      </Field>
      <Field compact name="inviteRole" label="Role" error={errors.role}>
        <Dropdown
          compact
          name="inviteRole"
          label="Role"
          value={role}
          placeholder="Choose a role"
          options={roleOptions(actor)}
          onChange={(value) => {
            setRole(value);
            setErrors({ ...errors, role: undefined });
          }}
          invalid={Boolean(errors.role)}
        />
      </Field>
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
          {pending ? "Saving…" : "Create invitation"}
        </Button>
      </div>
    </form>
  );
}

/** Change role, or turn access off and on. */
export function MemberRowActions({ actor, member, customRoles }: { actor: MemberRole; member: MemberList["members"][number]; customRoles: MemberList["customRoles"] }) {
  const [open, setOpen] = useState<"role" | "status" | null>(null);
  const close = () => setOpen(null);
  const active = member.status === "ACTIVE";

  return (
    <div className="flex justify-end gap-1">
      <Button isIconOnly aria-label={`Change the role of ${member.name}`} onPress={() => setOpen("role")} className={rowButton}>
        <Pencil aria-hidden="true" className="size-4" />
      </Button>
      <Button isIconOnly aria-label={`${active ? "Disable" : "Enable"} ${member.name}`} onPress={() => setOpen("status")} className={rowButton}>
        {active ? <Ban aria-hidden="true" className="size-4" /> : <RotateCcw aria-hidden="true" className="size-4" />}
      </Button>

      <Dialog isOpen={open === "role"} onClose={close}>
        <RoleForm actor={actor} member={member} customRoles={customRoles} onClose={close} />
      </Dialog>
      <StatusDialog
        isOpen={open === "status"}
        onClose={close}
        icon={active ? Ban : RotateCcw}
        label={active ? "Disable" : "Enable"}
        name={member.name}
        text={active ? "They lose access at once. Their past work stays in the records." : "They can open the workspace again with their role."}
        done={`${member.name} was ${active ? "disabled" : "enabled"}.`}
        onConfirm={() => changeMember(member.id, { action: active ? "disable" : "enable" })}
      />
    </div>
  );
}

type RoleFormProps = { actor: MemberRole; member: MemberList["members"][number]; customRoles: MemberList["customRoles"]; onClose: () => void };

function RoleForm({ actor, member, customRoles, onClose }: RoleFormProps) {
  // A built-in role is its own value. A custom one is "custom:" and its id.
  const current: string = member.customRole ? `custom:${member.customRole.id}` : member.role;
  const [role, setRole] = useState(current);
  const options = [...roleOptions(actor), ...customRoles.filter(({ canManage }) => canManage).map(({ id, name }) => ({ value: `custom:${id}`, label: name }))];
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setFormError("");
    try {
      const [, customRoleId] = role.split(":");
      const result = await changeMember(member.id, customRoleId ? { action: "customRole", customRoleId } : { action: "role", role: role as MemberRole });
      if (result.success) {
        successToast(`${member.name} is now ${options.find(({ value }) => value === role)?.label}.`);
        return onClose();
      }
      setFormError(result.message);
    } catch {
      setFormError(UNREACHABLE);
    }
    setPending(false);
  }

  return (
    <div className="space-y-4">
      <Modal.Heading className="type-large font-bold text-ink">Role of {member.name}</Modal.Heading>
      <p className="text-sm text-muted">The new role decides what they can open, from their next click.</p>
      <Dropdown compact name="memberRole" label="Role" value={role} placeholder="Choose a role" options={options} onChange={setRole} />
      {formError && (
        <p role="alert" className="rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button isDisabled={pending} onPress={onClose} className={compactButtonClass.plain}>
          Cancel
        </Button>
        <Button isPending={pending} isDisabled={role === current} onPress={save} className={compactButtonClass.main}>
          {pending ? "Saving…" : "Change role"}
        </Button>
      </div>
    </div>
  );
}

export function JoinRequestActions({ id, name, role }: { id: string; name: string; role: MemberRole }) {
  const [asking, setAsking] = useState<"approve" | "reject" | null>(null);
  const approve = asking === "approve";

  return (
    <div className="flex gap-2">
      <Button onPress={() => setAsking("approve")} className={compactButtonClass.main}>
        <Check aria-hidden="true" className="size-4" /> Approve
      </Button>
      <Button onPress={() => setAsking("reject")} className={compactButtonClass.outline}>
        <X aria-hidden="true" className="size-4" /> Reject
      </Button>
      <StatusDialog
        isOpen={asking !== null}
        onClose={() => setAsking(null)}
        icon={approve ? Check : X}
        label={approve ? "Approve" : "Reject"}
        name={name}
        text={approve ? `They join as ${ROLE_LABELS[role]} and get an email saying so.` : "They are not added. They can ask again."}
        done={approve ? `${name} is now a member.` : "The request was rejected."}
        onConfirm={() => decideJoinRequest(id, approve ? "approve" : "reject")}
      />
    </div>
  );
}

export function InvitationActions({ id, email }: { id: string; email: string }) {
  const [cancelling, setCancelling] = useState(false);
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  async function renew() {
    setPending(true);
    setError("");
    try {
      const result = await changeInvitation(id, "renew");
      if (result.success && result.token) setToken(result.token);
      else if (!result.success) setError(result.message);
    } catch {
      setError(UNREACHABLE);
    }
    setPending(false);
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button isPending={pending} onPress={renew} className={compactButtonClass.outline}>
        <Link2 aria-hidden="true" className="size-4" /> New link
      </Button>
      <Button isIconOnly aria-label={`Cancel the invitation for ${email}`} onPress={() => setCancelling(true)} className={rowButton}>
        <Trash2 aria-hidden="true" className="size-4" />
      </Button>

      <Dialog isOpen={Boolean(token)} onClose={() => setToken("")}>
        <Modal.Heading className="type-large font-bold text-ink">New invitation link</Modal.Heading>
        {token && <InviteLink token={token} email={email} />}
        <Button onPress={() => setToken("")} className={`${compactButtonClass.main} mt-5 w-full`}>
          Done
        </Button>
      </Dialog>
      <StatusDialog
        isOpen={cancelling}
        onClose={() => setCancelling(false)}
        icon={Trash2}
        label="Cancel invitation"
        back="Keep it"
        name={`for ${email}`}
        text="The link stops working at once."
        done="The invitation was cancelled."
        onConfirm={() => changeInvitation(id, "cancel")}
      />
    </div>
  );
}
